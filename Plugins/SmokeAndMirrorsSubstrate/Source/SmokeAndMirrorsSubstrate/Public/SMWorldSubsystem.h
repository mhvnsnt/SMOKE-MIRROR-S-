// Copyright Smoke & Mirrors.
//
// The substrate's home in the running game.
//
// A GameInstance subsystem, deliberately: it outlives level loads, it is
// reachable without a game mode, and it does not compete with ALyraGameMode.
// A parallel game mode would fight the Experience system, and the Experience
// system is the exact mechanism the dormant domains depend on (Law 16).

#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "SMWorld.h"
#include "SMWorldSubsystem.generated.h"

UCLASS()
class SMOKEANDMIRRORSSUBSTRATE_API USMWorldSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;
	virtual void Deinitialize() override;

	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|World")
	USMWorldState* GetWorldState() const { return WorldState; }

	/**
	 * Load the canonical /data files into the registries.
	 *
	 * The generators read JSON; they never have to remember a conversation
	 * (constitution/10). Called by the Game Feature action on activation, so
	 * the data arrives with the feature rather than at engine start.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	bool LoadCanonicalData(const FString& DataDirectory);

	/** True once the palette, materials and grammar are resolvable. */
	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|World")
	bool IsSubstrateReady() const { return bDataLoaded; }

	/**
	 * A domain is DECLARED, never acquired. Every domain is present in the
	 * world model from the first frame; only the player's model of reality
	 * changes (constitution/23).
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	void DeclareDomain(FName Id, FName State);

	/**
	 * THE ACTUAL PERSISTENCE PATH. Law 7: the world does not reset.
	 *
	 * Writes to Saved/SmokeAndMirrors/<Slot>.json in the same shape
	 * src/substrate/world.js writes, so neither runtime can drift into a
	 * private format.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	bool SaveWorld(const FString& Slot);

	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	bool LoadWorld(const FString& Slot);

	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|World")
	FString GetSavePath(const FString& Slot) const;

	/**
	 * True once a Game Feature activation populated this subsystem.
	 *
	 * A test that constructs a USMWorldState by hand proves nothing about the
	 * Lyra path, so the runtime proof asserts THIS rather than merely that an
	 * object exists.
	 */
	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|World")
	bool WasActivatedByGameFeature() const { return bActivatedByGameFeature; }

	/** Called only by USMGameFeatureAction_ActivateSubstrate. */
	void MarkActivatedByGameFeature() { bActivatedByGameFeature = true; }

private:
	UPROPERTY()
	TObjectPtr<USMWorldState> WorldState;

	bool bDataLoaded = false;
	bool bActivatedByGameFeature = false;
};
