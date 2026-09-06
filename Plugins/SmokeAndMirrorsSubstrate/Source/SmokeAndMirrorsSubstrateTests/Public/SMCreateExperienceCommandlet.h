// Copyright Smoke & Mirrors.
//
// Creates the minimum real Lyra Experience asset that activates the substrate.
//
// A .uasset is a binary package. It is not written by hand and it is not faked
// as text — the EDITOR creates it, here, during the authenticated runner
// execution, and then it is a real asset like any other.
//
// Deliberately REFLECTION-BASED. ULyraExperienceDefinition lives in LyraGame,
// and a compile-time dependency from this plugin on the game module would
// invert the layering: Lyra should not have to know the substrate exists for
// the substrate to build. Looking the class up by path keeps that direction
// correct and fails loudly if Lyra is absent, rather than failing to compile.
//
//   UnrealEditor-Cmd Lyra.uproject -run=SMCreateExperience

#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"


#include "SMCreateExperienceCommandlet.generated.h"

UCLASS(MinimalAPI)
class USMCreateExperienceCommandlet : public UCommandlet
{
	GENERATED_BODY()

public:
	virtual int32 Main(const FString& Params) override;
};

