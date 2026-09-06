// Copyright Smoke & Mirrors.

#include "SMWorldSubsystem.h"

#include "SMColor.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "HAL/PlatformFileManager.h"

void USMWorldSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);

	WorldState = NewObject<USMWorldState>(this);

	// The anchor exists from the first frame. The complex is not created when
	// the player arrives and not destroyed when they leave.
	WorldState->Anchor.RegionId = TEXT("complex");
	WorldState->Anchor.Roles.Add(TEXT("first_world"));
	WorldState->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);
	WorldState->Progression.CanReach.AddUnique(TEXT("complex"));

	UE_LOG(LogTemp, Log, TEXT("[S&M] World substrate initialised. Anchor: %s"),
		*WorldState->Anchor.RegionId.ToString());
}

void USMWorldSubsystem::Deinitialize()
{
	WorldState = nullptr;
	bDataLoaded = false;
	Super::Deinitialize();
}

void USMWorldSubsystem::DeclareDomain(FName Id, FName State)
{
	if (!WorldState) { return; }

	FSMDomain* Existing = WorldState->Domains.FindByPredicate(
		[Id](const FSMDomain& D) { return D.Id == Id; });

	if (Existing)
	{
		Existing->State = State;
		return;
	}

	FSMDomain Domain;
	Domain.Id = Id;
	Domain.State = State;
	Domain.bPresentFromFirstFrame = true;   // may only ever be true
	Domain.bAdditive = true;
	WorldState->Domains.Add(Domain);
}

bool USMWorldSubsystem::LoadCanonicalData(const FString& DataDirectory)
{
	auto ReadJson = [](const FString& Path, TSharedPtr<FJsonObject>& Out) -> bool
	{
		FString Text;
		if (!FFileHelper::LoadFileToString(Text, *Path)) { return false; }
		const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
		return FJsonSerializer::Deserialize(Reader, Out) && Out.IsValid();
	};

	// data/palette.json — the four anchors. Law 14: these are read, never
	// derived, and never "improved" by the loader.
	TSharedPtr<FJsonObject> Palette;
	const FString PalettePath = FPaths::Combine(DataDirectory, TEXT("palette.json"));
	if (!ReadJson(PalettePath, Palette))
	{
		UE_LOG(LogTemp, Error, TEXT("[S&M] Could not read %s"), *PalettePath);
		return false;
	}

	int32 TokenCount = 0;
	const TSharedPtr<FJsonObject>* Opening = nullptr;
	if (Palette->TryGetObjectField(TEXT("opening_palette"), Opening))
	{
		const TSharedPtr<FJsonObject>* Tokens = nullptr;
		if ((*Opening)->TryGetObjectField(TEXT("tokens"), Tokens))
		{
			for (const auto& Pair : (*Tokens)->Values)
			{
				FString Hex;
				if (Pair.Value->AsObject().IsValid() && Pair.Value->AsObject()->TryGetStringField(TEXT("hex"), Hex))
				{
					FSMColorSpec Spec;
					Spec.Kind = TEXT("hex");
					Spec.Params.Strings.Add(TEXT("hex"), Hex);
					Spec.Provenance = Pair.Key;
					USMColorLibrary::DefineToken(FName(*Pair.Key), Spec);
					++TokenCount;
				}
			}
		}
	}

	// data/palette-derived.json — the 96, in the SAME namespace. Nothing
	// downstream can tell an authored anchor from a derived colour, which is
	// the point.
	TSharedPtr<FJsonObject> Derived;
	if (ReadJson(FPaths::Combine(DataDirectory, TEXT("palette-derived.json")), Derived))
	{
		const TSharedPtr<FJsonObject>* Tokens = nullptr;
		if (Derived->TryGetObjectField(TEXT("tokens"), Tokens))
		{
			for (const auto& Pair : (*Tokens)->Values)
			{
				FString Hex;
				if (Pair.Value->AsObject().IsValid() && Pair.Value->AsObject()->TryGetStringField(TEXT("hex"), Hex))
				{
					FSMColorSpec Spec;
					Spec.Kind = TEXT("hex");
					Spec.Params.Strings.Add(TEXT("hex"), Hex);
					Spec.Provenance = Pair.Key;
					USMColorLibrary::DefineToken(FName(*Pair.Key), Spec);
					++TokenCount;
				}
			}
		}
	}

	bDataLoaded = TokenCount > 0;
	UE_LOG(LogTemp, Log, TEXT("[S&M] Loaded %d colour token(s) from %s"), TokenCount, *DataDirectory);
	return bDataLoaded;
}

FString USMWorldSubsystem::GetSavePath(const FString& Slot) const
{
	return FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("SmokeAndMirrors"), Slot + TEXT(".json"));
}

bool USMWorldSubsystem::SaveWorld(const FString& Slot)
{
	if (!WorldState) { return false; }

	// Refuse to write a world that violates its own invariants. A save is the
	// one artifact that outlives the session; writing a broken one would make
	// the violation permanent.
	TArray<FString> Errors;
	if (!WorldState->Validate(Errors))
	{
		for (const FString& E : Errors) { UE_LOG(LogTemp, Error, TEXT("[S&M] Refusing to save: %s"), *E); }
		return false;
	}

	return FFileHelper::SaveStringToFile(WorldState->ToJson(), *GetSavePath(Slot));
}

bool USMWorldSubsystem::LoadWorld(const FString& Slot)
{
	if (!WorldState) { return false; }

	FString Json;
	if (!FFileHelper::LoadFileToString(Json, *GetSavePath(Slot)))
	{
		UE_LOG(LogTemp, Warning, TEXT("[S&M] No save at %s"), *GetSavePath(Slot));
		return false;
	}

	// FromJson leaves the live world untouched if the payload is invalid.
	return WorldState->FromJson(Json);
}
