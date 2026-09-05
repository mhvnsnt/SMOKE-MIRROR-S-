// Copyright Smoke & Mirrors.
//
// DETERMINISTIC GAMEPLAY OPTICS (constitution/06, Law 8).
//
// Unreal's renderer makes the world beautiful and is allowed to differ across
// device tiers. THIS layer decides what is true. A puzzle must resolve
// identically on the lowest supported Android tier and on a desktop machine
// with every advanced feature enabled.
//
// Lumen and hardware ray tracing are the VISUAL implementation. They are never
// load-bearing, never queried by this file, and never a requirement.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/BoxComponent.h"
#include "SMColor.h"
#include "SMOptics.generated.h"

/** Required state per gameplay ray. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMRay
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadWrite, Category = "Optics") FVector Origin = FVector::ZeroVector;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") FVector Direction = FVector::ForwardVector;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") FSMColor Color;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float Energy = 1.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float Intensity = 1.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float Range = 10000.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float BeamWidth = 12.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") FVector HitPoint = FVector::ZeroVector;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") FVector HitNormal = FVector::UpVector;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float ReflectedEnergy = 0.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float TransmittedEnergy = 0.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float AbsorbedEnergy = 0.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") float Scatter = 0.f;
	UPROPERTY(BlueprintReadWrite, Category = "Optics") int32 RecursionDepth = 0;
};

/**
 * A light source the player can physically pick up, carry, aim, drop and break.
 *
 * A light is a PROPERTY OF AN OBJECT, not a free-floating actor. That is why
 * this derives from AActor with a mesh and a physics body rather than from a
 * light actor: it can fall, be occluded, roll under something, or shatter.
 */
UCLASS(Blueprintable)
class SMOKEANDMIRRORSSUBSTRATE_API ASMLightEmitter : public AActor
{
	GENERATED_BODY()

public:
	ASMLightEmitter();

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Smoke & Mirrors|Light")
	TObjectPtr<UStaticMeshComponent> Body;

	/** The VISUAL half. Beautiful, tier-dependent, and never consulted for gameplay. */
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Smoke & Mirrors|Light")
	TObjectPtr<USpotLightComponent> Visual;

	/** The colour SPECIFICATION. Authoring names a token; it never names a hex. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Light")
	FSMColorSpec ColorSpec;

	/** Separate parameters, per constitution/07. Colour is not intensity. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Light")
	float Intensity = 1.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Light")
	float Energy = 1.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Light")
	float BeamWidth = 12.f;

	/** constitution/07's stated API. Applies to the visual light AND the ray state. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Light")
	void SetLightColorFromHex(const FString& HexCode, float InIntensity = 1.f);

	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Light")
	void SetLightColorFromToken(FName Token, float InIntensity = 1.f);

	/** The gameplay ray this emitter contributes. Deterministic; never read from the renderer. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Light")
	FSMRay BuildGameplayRay() const;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FSMOnWavelengthMatched, const FSMRay&, Ray, float, Margin);

/**
 * A receptor. The puzzle-facing end of the deterministic simulation.
 *
 * It matches on the RESOLVED optical state, with an explicit tolerance and an
 * explicit energy threshold, so "close enough" is a designed number rather than
 * a float accident that differs between devices.
 */
UCLASS(Blueprintable)
class SMOKEANDMIRRORSSUBSTRATE_API ASMPhotonReceptor : public AActor
{
	GENERATED_BODY()

public:
	ASMPhotonReceptor();

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Smoke & Mirrors|Optics")
	TObjectPtr<UBoxComponent> Volume;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Optics")
	FSMColorSpec TargetSpec;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Optics")
	float Tolerance = 0.05f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Smoke & Mirrors|Optics")
	float EnergyThreshold = 0.1f;

	/**
	 * Law 6: this fires a delegate. It does NOT print "SYNERGY DISCOVERED",
	 * open a codex entry, or announce that two systems touched.
	 */
	UPROPERTY(BlueprintAssignable, Category = "Smoke & Mirrors|Optics")
	FSMOnWavelengthMatched OnWavelengthMatched;

	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Optics")
	bool ReceiveRay(const FSMRay& Ray);
};
