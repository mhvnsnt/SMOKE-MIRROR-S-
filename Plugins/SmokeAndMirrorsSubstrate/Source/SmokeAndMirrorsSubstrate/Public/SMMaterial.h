// Copyright Smoke & Mirrors.
//
// MATERIAL — a point in a continuous property space plus a stack of conditions.
// Never a type, never a class hierarchy, never EMaterialType.
//
// "Chrome" is not Material #7. It is an instance whose numbers happen to behave
// like chrome, and a future material can be any other combination without this
// header changing.

#pragma once

#include "CoreMinimal.h"
#include "SMColor.h"
#include "SMSubstrateRegistry.h"
#include "SMMaterial.generated.h"

/** One condition applied to a property vector. `Id` is an FName, not an enum. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMCondition
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	FName Id;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float Amount = 1.f;
};

/**
 * A material specification. Composes from an optional base, then folds its
 * conditions over the result. Conditions compose in any order and any
 * combination, which is why the reachable material set is unbounded from a
 * handful of bases.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMMaterialSpec
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	FName Id;

	/** Identity, not type. Optional composition source. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	FName Base;

	/** Known axes are range-checked; unknown axes pass through. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	FSMPropertyBag Properties;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	TMap<FName, FSMColorSpec> ColorSlots;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Material")
	TArray<FSMCondition> Conditions;
};

/** The resolved vector an adapter consumes. Canonical numbers only. */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMResolvedMaterial
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Material")
	FSMPropertyBag Properties;

	UPROPERTY(BlueprintReadOnly, Category = "Material")
	TMap<FName, FSMColor> Colors;

	UPROPERTY(BlueprintReadOnly, Category = "Material")
	TArray<FName> UnresolvedConditions;

	double Get(FName Key, double Default) const { return Properties.GetScalar(Key, Default); }
};

/** A condition mutates the vector in place. Registering one is a single call. */
using FSMConditionFn = TFunction<void(FSMResolvedMaterial& /*InOut*/, float /*Amount*/)>;

UCLASS()
class SMOKEANDMIRRORSSUBSTRATE_API USMMaterialLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Material")
	static FSMResolvedMaterial ResolveMaterial(const FSMMaterialSpec& Spec);

	UFUNCTION(BlueprintCallable, Category = "Smoke & Mirrors|Material")
	static void DefineMaterial(FName Id, const FSMMaterialSpec& Spec);

	/** Register a CONDITION. No enum gains a value; no switch gains a case. */
	static void RegisterCondition(FName Id, FSMConditionFn Fn);

	/**
	 * LAW 4. Solidity is DECLARED, never derived. This exists so the answer is
	 * one obvious call site rather than an assumption spread through adapters:
	 * an invisible material is exactly as solid as a floodlit one.
	 */
	UFUNCTION(BlueprintPure, Category = "Smoke & Mirrors|Material")
	static bool DoesMaterialAffectCollision() { return false; }
};
