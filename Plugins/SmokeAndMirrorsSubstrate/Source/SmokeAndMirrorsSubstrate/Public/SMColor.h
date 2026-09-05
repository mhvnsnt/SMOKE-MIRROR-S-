// Copyright Smoke & Mirrors.
//
// COLOUR — continuous data, never an enum (constitution/07, /22).
//
// A colour is a SPECIFICATION that resolves to a canonical optical state.
// Gameplay code names a TOKEN; it never names a hex. Procedural colours are
// generated into the same namespace at runtime and are indistinguishable
// downstream from an authored anchor.
//
// Anchors (Law 14): #081052, #72FF18, #4000FF, #FF8A00. They are floors, not
// ceilings, and they are not the palette.

#pragma once

#include "CoreMinimal.h"
#include "SMSubstrateRegistry.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "SMColor.generated.h"

/**
 * How a colour was authored. `Kind` is an FName resolved through a registry:
 * hex, rgb, linear, oklch, wavelength, spectrum, temperature, token, op,
 * relation, field — and whatever is registered next.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMColorSpec
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Colour")
	FName Kind = TEXT("hex");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Colour")
	FSMPropertyBag Params;

	/** Kept so an authored anchor is never lost behind its resolved numbers. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Colour")
	FString Provenance;
};

/** One sample of a spectral power distribution. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMSpectralSample
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Colour")
	float Nanometres = 550.f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Colour")
	float Power = 1.f;
};

/**
 * The canonical form. The ONLY form consumers see.
 *
 * Hex is the human-facing representation, not the limit: two colours that
 * render to the same hex may carry different spectral content and therefore
 * behave differently against the same material.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMColor
{
	GENERATED_BODY()

	/** Linear, unbounded above 1.0 — that is how an emitter exceeds display white. */
	UPROPERTY(BlueprintReadOnly, Category = "Colour")
	FLinearColor Linear = FLinearColor::Gray;

	/** Present only where spectral behaviour is load-bearing. */
	UPROPERTY(BlueprintReadOnly, Category = "Colour")
	TArray<FSMSpectralSample> Spectrum;

	UPROPERTY(BlueprintReadOnly, Category = "Colour")
	float Luminance = 0.f;

	/** Set when no resolver was registered for the requested kind. */
	UPROPERTY(BlueprintReadOnly, Category = "Colour")
	FName Unresolved;

	bool IsResolved() const { return Unresolved.IsNone(); }
};

/** Signature of a colour-kind resolver. */
using FSMColorResolver = TFunction<FSMColor(const FSMColorSpec&)>;

/**
 * The colour subsystem. Owns the kind registry, the operator registry and the
 * token namespace, all loaded from /data at startup.
 */
UCLASS()
class SMOKEANDMIRRORSSUBSTRATE_API USMColorLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/**
	 * constitution/07's stated entry point. Accepts "#RRGGBB" and "RRGGBB",
	 * case-insensitive, with explicit sRGB -> linear conversion.
	 *
	 * Invalid input produces a DEFINED FALLBACK and a warning. Never a crash,
	 * never a silent black.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Colour")
	static FLinearColor SetLightColorFromHex(const FString& HexCode, float Intensity = 1.f);

	/** Resolve any registered kind to canonical form. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Colour")
	static FSMColor ResolveColor(const FSMColorSpec& Spec);

	/** Resolve a token from the namespace: Ambient.*, Discovery.*, Warm.*, Derived.*, Procedural.*. */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Colour")
	static FSMColor ResolveToken(FName Token);

	/**
	 * Write a colour into the token namespace at runtime. A generated colour is
	 * indistinguishable downstream from an authored one, which is the point.
	 */
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Colour")
	static void DefineToken(FName Token, const FSMColorSpec& Spec);

	/** Register a colour KIND. One call; no enum, no switch, no renderer change. */
	static void RegisterKind(FName Kind, FSMColorResolver Resolver);

	/** Perceptual space, for "slightly deeper than the anchor" without hue drift. */
	static FVector LinearToOklab(const FLinearColor& In);
	static FLinearColor OklabToLinear(const FVector& Lab);

	/** A heated material EMITS. Nobody assigns it a colour. */
	static FLinearColor TemperatureToLinear(float Kelvin);
};
