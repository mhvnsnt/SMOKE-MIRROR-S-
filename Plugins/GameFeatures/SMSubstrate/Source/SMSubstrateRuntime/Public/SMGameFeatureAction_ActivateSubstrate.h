// Copyright Smoke & Mirrors.
//
// THE ACTIVATION PATH.
//
// This is how the substrate comes alive, and it is deliberately Lyra's own
// mechanism rather than a parallel one:
//
//     ULyraExperienceDefinition
//       └── GameFeaturesToEnable: SMSubstrate
//             └── UGameFeatureAction_ActivateSubstrate
//                   └── USMWorldSubsystem  (loads /data, declares domains)
//
// LAW 16 — RETAINED IS NOT ACTIVATED. This plugin ships EnabledByDefault:false,
// ExplicitlyLoaded:true, BuiltInInitialFeatureState:Registered. It is compiled,
// complete and present while contributing no actors, no input and no UI until
// an Experience names it. The absence a player experiences is genuine (Law 3)
// and no ceiling is visible (Law 2).
//
// LAWS 2, 3, 6 — activation is never triggered by a menu, an unlock, an
// achievement, an act number, or an announcement. It is triggered by an
// Experience, which is world state.

#pragma once

#include "CoreMinimal.h"
#include "GameFeatureAction.h"
#include "SMGameFeatureAction_ActivateSubstrate.generated.h"

UCLASS(MinimalAPI, DisplayName = "Activate Smoke & Mirrors Substrate")
class USMGameFeatureAction_ActivateSubstrate : public UGameFeatureAction
{
	GENERATED_BODY()

public:
	//~UGameFeatureAction
	virtual void OnGameFeatureActivating(FGameFeatureActivatingContext& Context) override;
	virtual void OnGameFeatureDeactivating(FGameFeatureDeactivatingContext& Context) override;
	//~End of UGameFeatureAction

	/**
	 * Where the canonical data lives, relative to the project directory.
	 *
	 * The generator reads JSON (constitution/10). These are the same files the
	 * browser preview and tests/substrate.test.mjs read, so the two runtimes
	 * cannot drift apart by editing one of them.
	 */
	UPROPERTY(EditAnywhere, Category = "Smoke & Mirrors")
	FString DataDirectory = TEXT("data");

	/**
	 * Domains this Experience makes ACTIVE. Everything not listed stays
	 * dormant — present in the world model, contributing nothing perceivable.
	 *
	 * FName, not an enum: adding a domain must never require changing this
	 * class, a save format, or anything downstream (constitution/22).
	 */
	UPROPERTY(EditAnywhere, Category = "Smoke & Mirrors")
	TArray<FName> ActiveDomains = {
		TEXT("LIGHT"), TEXT("COLOUR"), TEXT("MATERIAL"), TEXT("GEOMETRY"),
		TEXT("PHYSICS"), TEXT("SPACE"), TEXT("PERCEPTION"), TEXT("PERSISTENCE")
	};

	/**
	 * Domains declared but held dormant. They exist from the first frame; only
	 * the player's model of reality changes (constitution/23).
	 */
	UPROPERTY(EditAnywhere, Category = "Smoke & Mirrors")
	TArray<FName> DormantDomains = {
		TEXT("CLIMATE"), TEXT("ECOLOGY"), TEXT("BIOLOGY"), TEXT("SPECIES"),
		TEXT("CULTURE"), TEXT("SOCIETY"), TEXT("LANGUAGE"), TEXT("TECHNOLOGY"),
		TEXT("FACTION"), TEXT("RELATIONSHIPS"), TEXT("HISTORY")
	};
};
