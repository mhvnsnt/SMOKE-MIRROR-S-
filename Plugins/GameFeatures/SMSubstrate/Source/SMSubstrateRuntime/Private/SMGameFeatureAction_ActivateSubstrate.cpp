// Copyright Smoke & Mirrors.

#include "SMGameFeatureAction_ActivateSubstrate.h"

#include "SMWorldSubsystem.h"
#include "Engine/GameInstance.h"
#include "GameFeaturesSubsystemSettings.h"
#include "Misc/Paths.h"

void USMGameFeatureAction_ActivateSubstrate::OnGameFeatureActivating(FGameFeatureActivatingContext& Context)
{
	Super::OnGameFeatureActivating(Context);

	const FString DataPath = FPaths::Combine(FPaths::ProjectDir(), DataDirectory);

	// A Game Feature can be active for several worlds at once. Context tells us
	// which ones this activation applies to, and iterating it is the difference
	// between activating the feature and activating it everywhere.
	for (const FWorldContext& WorldContext : GEngine->GetWorldContexts())
	{
		if (!Context.ShouldApplyToWorldContext(WorldContext)) { continue; }

		UGameInstance* GameInstance = WorldContext.OwningGameInstance;
		if (!GameInstance) { continue; }

		USMWorldSubsystem* Substrate = GameInstance->GetSubsystem<USMWorldSubsystem>();
		if (!Substrate)
		{
			UE_LOG(LogTemp, Error, TEXT("[S&M] USMWorldSubsystem is missing — the substrate plugin is not enabled."));
			continue;
		}

		if (!Substrate->LoadCanonicalData(DataPath))
		{
			// Not fatal. A missing data directory means the substrate has no
			// tokens, which is a loud, visible, diagnosable state — not a
			// silent black (constitution/07).
			UE_LOG(LogTemp, Error, TEXT("[S&M] Canonical data did not load from %s"), *DataPath);
		}

		// Declare every domain, then set state. THE UNIVERSE DOES NOT ACQUIRE
		// DOMAINS: a domain that becomes perceivable at 80%% was declared here,
		// at the first activation, exactly like the ones active from the start.
		for (const FName& Domain : DormantDomains) { Substrate->DeclareDomain(Domain, TEXT("dormant")); }
		for (const FName& Domain : ActiveDomains)  { Substrate->DeclareDomain(Domain, TEXT("active")); }

		// Provenance. The runtime proof asserts the substrate was brought up by
		// THIS path, not by a test constructing an object; without this flag a
		// passing test would prove nothing about Lyra.
		Substrate->MarkActivatedByGameFeature();

		TArray<FString> Errors;
		if (!Substrate->GetWorldState()->Validate(Errors))
		{
			for (const FString& E : Errors)
			{
				UE_LOG(LogTemp, Error, TEXT("[S&M] World invariant violated: %s"), *E);
			}
		}
		else
		{
			UE_LOG(LogTemp, Log, TEXT("[S&M] Substrate active. %d domain(s) declared, anchor '%s' intact."),
				Substrate->GetWorldState()->Domains.Num(),
				*Substrate->GetWorldState()->Anchor.RegionId.ToString());
		}
	}
}

void USMGameFeatureAction_ActivateSubstrate::OnGameFeatureDeactivating(FGameFeatureDeactivatingContext& Context)
{
	// LAW 17. Deactivating the FEATURE does not delete the WORLD. The world
	// state lives on the GameInstance subsystem and survives; a place is never
	// unloaded from the canonical model because something was switched off.
	UE_LOG(LogTemp, Log, TEXT("[S&M] Substrate feature deactivating. World state is retained."));

	Super::OnGameFeatureDeactivating(Context);
}
