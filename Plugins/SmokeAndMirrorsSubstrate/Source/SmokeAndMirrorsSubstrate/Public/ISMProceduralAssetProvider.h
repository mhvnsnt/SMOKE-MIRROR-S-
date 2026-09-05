// Copyright Smoke & Mirrors.
//
// D4 — the loading layer is plugin-agnostic.
//
// Gameplay and generation talk to THIS interface. glTFRuntime is the leading
// candidate implementation and is NOT VERIFIED against UE 5.3; a failed
// verification must cost an implementation, not a redesign. Nothing outside
// the asset system may reference a plugin's types.
//
//      IProceduralAssetProvider
//               |
//         Asset System
//               |
//   glTFRuntime | future loader | native UE

#pragma once

#include "CoreMinimal.h"
#include "UObject/Interface.h"
#include "ISMProceduralAssetProvider.generated.h"

UINTERFACE(MinimalAPI, Blueprintable)
class USMProceduralAssetProvider : public UInterface
{
	GENERATED_BODY()
};

class SMOKEANDMIRRORSSUBSTRATE_API ISMProceduralAssetProvider
{
	GENERATED_BODY()

public:
	/** Load a mesh at runtime. Async; the caller never blocks a frame on I/O. */
	virtual void RequestMesh(const FString& AssetId, TFunction<void(UStaticMesh*)> OnLoaded) = 0;

	/** Whether this provider can serve the asset at all, without loading it. */
	virtual bool CanProvide(const FString& AssetId) const = 0;

	/** Runtime collision is REQUIRED, not optional: Law 4 has no exceptions for streamed assets. */
	virtual bool ProvidesCollision() const = 0;
};
