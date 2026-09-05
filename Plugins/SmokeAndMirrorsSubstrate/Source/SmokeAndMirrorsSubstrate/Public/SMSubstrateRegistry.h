// Copyright Smoke & Mirrors.
//
// THE REGISTRY PATTERN — the technical form of "open by construction" (22).
//
// Every identifier for a universe concept is an FName resolved through a
// registry, never an enum. Registering a resolver is the ONLY thing required
// to add a colour kind, a material condition, a geometry form, a shape move,
// a light distribution or a domain. No enum gains a value; no switch gains a
// case; no renderer changes.
//
// Forbidden, permanently: EColorType, EMaterialType, EShapeType, ELightType,
// ECreatureType, EDomainType, and every other finite universe list.

#pragma once

#include "CoreMinimal.h"
#include "SMSubstrateRegistry.generated.h"

/**
 * A generic name -> resolver registry.
 *
 * An unregistered name is a REGISTRATION GAP, never a crash and never a silent
 * fallback the caller cannot detect: Resolve() returns false and leaves the
 * output untouched so the caller can record the gap.
 */
template <typename TResolver>
class TSMRegistry
{
public:
	void Register(FName Id, TResolver&& Resolver)
	{
		checkf(!Id.IsNone(), TEXT("A substrate identifier may not be None."));
		Resolvers.Add(Id, MoveTemp(Resolver));
	}

	bool Contains(FName Id) const { return Resolvers.Contains(Id); }

	const TResolver* Find(FName Id) const { return Resolvers.Find(Id); }

	void GetKnown(TArray<FName>& Out) const { Resolvers.GetKeys(Out); }

	int32 Num() const { return Resolvers.Num(); }

private:
	TMap<FName, TResolver> Resolvers;
};

/**
 * A property bag. The open half of every substrate type.
 *
 * Known axes are range-checked by the schema and by the model; unknown axes
 * pass through untouched and are ignored by consumers that do not know them.
 * This is what lets a future agent add a property without touching a struct.
 */
USTRUCT(BlueprintType)
struct SMOKEANDMIRRORSSUBSTRATE_API FSMPropertyBag
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Substrate")
	TMap<FName, double> Scalars;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Substrate")
	TMap<FName, FString> Strings;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Substrate")
	TMap<FName, FLinearColor> Colors;

	double GetScalar(FName Key, double Default) const
	{
		const double* Found = Scalars.Find(Key);
		return Found ? *Found : Default;
	}

	void SetScalar(FName Key, double Value) { Scalars.Add(Key, Value); }

	bool Has(FName Key) const { return Scalars.Contains(Key) || Strings.Contains(Key) || Colors.Contains(Key); }
};
