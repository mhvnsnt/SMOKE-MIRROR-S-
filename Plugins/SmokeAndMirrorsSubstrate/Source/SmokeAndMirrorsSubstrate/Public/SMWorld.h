// Copyright Smoke & Mirrors.
//
// THE CANONICAL WORLD (constitution/23, Law 17).
//
// THE COMPLEX IS AN ANCHOR, NOT A PHASE. It is never deleted, never unloaded
// from the canonical model, never replaced, and never rendered obsolete merely
// because the player discovered a larger world.
//
// Nothing here is completed. A mission completes; a place does not.

#pragma once

#include "CoreMinimal.h"
#include "UObject/Object.h"
#include "SMSubstrateRegistry.h"
#include "SMWorld.generated.h"

/**
 * A domain. `Id` and `State` are FNames. There is no EDomainType, and this
 * registry is not a second finite universe enum.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMDomain
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Id;

	/** active | dormant | revealed | composed | unknown — open. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName State = TEXT("dormant");

	/**
	 * THE UNIVERSE DOES NOT ACQUIRE DOMAINS. A domain visible at 80% was there
	 * at 0%; what changed is the player's model of reality. This may only ever
	 * be true, and Validate() enforces it.
	 */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bPresentFromFirstFrame = true;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bAdditive = true;
};

/** A non-terminal lifecycle entry. None of these states means finished. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMLifecycleEntry
{
	GENERATED_BODY()

	/** created | modified | damaged | rebuilt | inhabited | abandoned | memorialised | revisited | transformed — open. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName State;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Author = TEXT("player");

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bTerminal = false;
};

/**
 * One layer of accreted history.
 *
 * A wall is never Wall(position, material). It becomes wall + damage + paint +
 * lighting + objects placed nearby + player history + environmental changes +
 * other actors' reactions — and none of those is a completed phase.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMAccretion
{
	GENERATED_BODY()

	/** damage | mark | paint | placement | construction | destruction | wear | growth | reaction — open. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Kind;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Author = TEXT("player");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FSMPropertyBag Data;

	/**
	 * The player authors meaning; the world never names it. One player's
	 * arrangement is a shrine; another walks past and sees nothing. Both are
	 * correct, and neither gets a notification.
	 */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bLabelledByGame = false;
};

USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMRegion
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Id;

	/** object | local_rooms | complex | hidden_complex_infrastructure | external_regions | continental_procedural_world | ... open. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName Scale = TEXT("complex");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	int32 Seed = 0;

	/** REQUIRED for every region outside the complex: the path home. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName AnchorRef;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	TArray<FName> DomainsBound;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	TArray<FSMLifecycleEntry> Lifecycle;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	TArray<FSMAccretion> Accretion;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bUnloadedWhenInactive = false;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World")
	bool bContinuesWhilePlayerElsewhere = true;
};

/** The anchor invariant, as a struct whose flags may only ever hold one value. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMAnchor
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	FName RegionId = TEXT("complex");

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World") bool bPersistent = true;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World") bool bInCanonicalModel = true;
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World") bool bDeprecated = false;

	/** Gains roles over time; never loses them. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	TArray<FName> Roles;

	/** Travel home is physical and bidirectional. It is never a menu. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "World")
	TMap<FName, bool> PhysicalLinks;
};

/**
 * Progression records what the player KNOWS, CAN DO and CAN REACH. It never
 * marks a location or a world as completed, and it is never gated on an act
 * number or a completion percentage.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMProgression
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FName> Knows;
	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FName> CanDo;
	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FName> CanReach;
	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FName> Memory;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World") bool bEscapeIsAMission = false;
};

UCLASS()
class SMOKEANDMIRRORSSUBSTRATE_API USMWorldState : public UObject
{
	GENERATED_BODY()

public:
	UPROPERTY(BlueprintReadOnly, Category = "World") FSMAnchor Anchor;
	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FSMRegion> Regions;
	UPROPERTY(BlueprintReadOnly, Category = "World") TArray<FSMDomain> Domains;
	UPROPERTY(BlueprintReadOnly, Category = "World") FSMProgression Progression;

	/** Law 7. May only ever be false. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "World") bool bResetPermitted = false;

	/**
	 * The invariants of data/schema, checked in code so a violation fails a
	 * test rather than surviving to a review. Mirrors validateWorld() in
	 * src/substrate/world.js — the two must agree.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	bool Validate(TArray<FString>& OutErrors) const;

	/**
	 * Reaching an outer world gives the complex roles; it never takes any away.
	 *
	 * Returns by VALUE: UHT rejects a UFUNCTION that returns a reference, and a
	 * reference into Regions would dangle the moment the array reallocates.
	 * FindRegion() is the mutable accessor and is deliberately not reflected.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	FSMRegion GenerateRegion(FName Id, FName Scale, int32 Seed);

	/** Not a UFUNCTION. Callers must not hold this across a mutation of Regions. */
	FSMRegion* FindRegion(FName Id);

	/**
	 * PERSISTENCE (Law 7, Law 17).
	 *
	 * Serialises to plain JSON — the same shape src/substrate/world.js writes,
	 * so a save is readable by both runtimes and neither can drift into a
	 * private format. A region stores its SEED and its accreted history, never
	 * its resolved geometry: reload re-derives from the seed and applies the
	 * history on top, which is authoritative where the two disagree.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	FString ToJson() const;

	/** Returns false and leaves the state untouched if the payload is invalid. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	bool FromJson(const FString& Json);

	/** Law 17. A place accumulates states and none of them is terminal. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	void RecordLifecycle(FName RegionId, FName State, FName Author);

	/** A wall is never Wall(position, material). */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|World")
	void Accrete(FName RegionId, FName Kind, FName Author);
};
