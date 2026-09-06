// Copyright Smoke & Mirrors.

#include "SMOptics.h"

#include "SMColor.h"

ASMLightEmitter::ASMLightEmitter()
{
	PrimaryActorTick.bCanEverTick = false;

	// A light is a PROPERTY OF AN OBJECT, not a free-floating actor. The mesh
	// is the root so the thing can be carried, dropped, occluded and broken.
	Body = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Body"));
	SetRootComponent(Body);
	Body->SetSimulatePhysics(true);
	Body->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);

	Visual = CreateDefaultSubobject<USpotLightComponent>(TEXT("Visual"));
	Visual->SetupAttachment(Body);
	// The VISUAL half. Beautiful, tier-dependent, and never consulted for
	// gameplay (Law 8).
	Visual->SetOuterConeAngle(BeamWidth);
}

void ASMLightEmitter::SetLightColorFromHex(const FString& HexCode, float InIntensity)
{
	const FLinearColor Colour = USMColorLibrary::SetLightColorFromHex(HexCode, 1.f);
	Intensity = InIntensity;

	if (Visual)
	{
		Visual->SetLightColor(Colour);
		Visual->SetIntensity(InIntensity);
	}

	// Keep the specification, not only the resolved numbers, so the authored
	// anchor is never lost behind them (Law 14).
	ColorSpec.Kind = TEXT("hex");
	ColorSpec.Params.Strings.Add(TEXT("hex"), HexCode);
}

void ASMLightEmitter::SetLightColorFromToken(FName Token, float InIntensity)
{
	const FSMColor Resolved = USMColorLibrary::ResolveToken(Token);
	Intensity = InIntensity;

	if (Visual)
	{
		Visual->SetLightColor(Resolved.Linear);
		Visual->SetIntensity(InIntensity);
	}

	ColorSpec.Kind = TEXT("token");
	ColorSpec.Params.Strings.Add(TEXT("token"), Token.ToString());
	ColorSpec.Provenance = Token.ToString();
}

FSMRay ASMLightEmitter::BuildGameplayRay() const
{
	FSMRay Ray;
	Ray.Origin = GetActorLocation();
	Ray.Direction = GetActorForwardVector();
	Ray.Color = USMColorLibrary::ResolveColor(ColorSpec);
	Ray.Intensity = Intensity;
	Ray.Energy = Energy;
	Ray.BeamWidth = BeamWidth;
	Ray.RecursionDepth = 0;
	// Deterministic by construction: everything above comes from actor state
	// and the colour registry, never from the renderer.
	return Ray;
}

ASMPhotonReceptor::ASMPhotonReceptor()
{
	PrimaryActorTick.bCanEverTick = false;

	Volume = CreateDefaultSubobject<UBoxComponent>(TEXT("Volume"));
	SetRootComponent(Volume);
	Volume->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
}

bool ASMPhotonReceptor::ReceiveRay(const FSMRay& Ray)
{
	if (Ray.Energy < EnergyThreshold)
	{
		return false;
	}

	const FSMColor Target = USMColorLibrary::ResolveColor(TargetSpec);

	// Compared on the RESOLVED optical state with an explicit tolerance, so
	// "close enough" is a designed number rather than a float accident that
	// differs between devices (Law 8).
	const float Delta = FMath::Max3(
		FMath::Abs(Ray.Color.Linear.R - Target.Linear.R),
		FMath::Abs(Ray.Color.Linear.G - Target.Linear.G),
		FMath::Abs(Ray.Color.Linear.B - Target.Linear.B));

	if (Delta > Tolerance)
	{
		return false;
	}

	// Law 6: a delegate. Not "SYNERGY DISCOVERED", not a codex entry, not an
	// announcement that two systems touched.
	OnWavelengthMatched.Broadcast(Ray, Tolerance - Delta);
	return true;
}
