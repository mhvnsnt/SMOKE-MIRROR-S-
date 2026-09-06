// Copyright Smoke & Mirrors.
//
// GEOMETRY — a vocabulary, not a catalogue. Every named form declares its
// derivation from a six-operation kernel (profile, extrude, sweep, revolve,
// loft, boolean), which is the proof that the list is convenience and not
// ceiling. There is no EShapeType and no Rock_183.

#pragma once

#include "CoreMinimal.h"
#include "Math/RandomStream.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "SMSubstrateRegistry.h"
#include "SMGeometry.generated.h"

/**
 * LAW 4, as data. Collision is declared here and NEVER derived from any
 * visibility, material or perception value. `bDerivedFromVisibility` exists so
 * that the violation would have to be written on purpose.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMCollision
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	bool bSolid = true;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Representation = TEXT("simple");

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Geometry")
	bool bDerivedFromVisibility = false;
};

/** One node of a compiled composition. Kernels only: box, cylinder, plane, void, aperture. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMGeometryNode
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Kernel = TEXT("box");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FVector Size = FVector::OneVector;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FTransform Transform;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Material;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Role;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FSMCollision Collision;
};

/** A form or an operator. `Form` and `Op` are FNames resolved through registries. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMGeometrySpec
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Form = TEXT("box");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FSMPropertyBag Params;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FTransform Transform;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Geometry")
	FName Material;
};

using FSMFormFn = TFunction<void(const FSMPropertyBag& /*Params*/, FRandomStream& /*Rng*/, TArray<FSMGeometryNode>& /*Out*/)>;

/** VR-002 — the primary target plate's rule, as a measurement rather than an opinion. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMPlaneOpposition
{
	GENERATED_BODY()

	/** Area fractions over every face of every solid node. */
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float Lit = 0.f;
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float Dark = 0.f;

	/**
	 * The discriminator. An axis-aligned composition has NO oblique area
	 * however many boxes it contains, and oblique area — surfaces at
	 * intermediate angles, where the falloff across the face is the gradient
	 * the eye reads as lit metal — is what separates the plate from flat panels.
	 */
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float Oblique = 0.f;

	UPROPERTY(BlueprintReadOnly, Category = "Geometry") int32 Measured = 0;

	/** Most and least beam-aligned face normal found. MinAlign starts at 1 so
	 *  the first measurement lowers it; starting at 0 would report every
	 *  composition as maximally opposed, which is a lie in the safe direction. */
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float MaxAlign = 0.f;
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float MinAlign = 1.f;
	UPROPERTY(BlueprintReadOnly, Category = "Geometry") float Spread = 0.f;
};

UCLASS()
class SMOKEANDMIRRORSSUBSTRATE_API USMGeometryLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** Register a FORM. One call; no new class, no new asset type. */
	static void RegisterForm(FName Form, FSMFormFn Fn);

	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Geometry")
	static void Compile(const FSMGeometrySpec& Spec, int32 Seed, TArray<FSMGeometryNode>& Out);

	/** LAW 11 — negative space is measured on the node set, never eyeballed. */
	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|Geometry")
	static float NegativeSpace(const TArray<FSMGeometryNode>& Nodes);

	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|Geometry")
	static FSMPlaneOpposition MeasurePlaneOpposition(const TArray<FSMGeometryNode>& Nodes, FVector BeamDirection);
};
