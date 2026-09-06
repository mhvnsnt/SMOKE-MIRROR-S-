// Copyright Smoke & Mirrors.

#include "SMCreateExperienceCommandlet.h"

#include "AssetRegistry/AssetRegistryModule.h"
#include "Misc/PackageName.h"
#include "UObject/Package.h"
#include "UObject/SavePackage.h"
#include "UObject/UnrealType.h"

int32 USMCreateExperienceCommandlet::Main(const FString& Params)
{
	const FString PackagePath = TEXT("/Game/SmokeAndMirrors/Experiences/B_SMSubstrateExperience");
	const FString AssetName = TEXT("B_SMSubstrateExperience");

	// Find Lyra's Experience class without linking against it.
	UClass* ExperienceClass = FindObject<UClass>(nullptr, TEXT("/Script/LyraGame.LyraExperienceDefinition"));
	if (!ExperienceClass)
	{
		UE_LOG(LogTemp, Error,
			TEXT("[S&M] ULyraExperienceDefinition was not found. Either LyraGame is not loaded, or this is "
			     "not the canonical Lyra project. Not creating a stand-in: an Experience that Lyra does not "
			     "recognise would prove nothing."));
		return 1;
	}

	if (FPackageName::DoesPackageExist(PackagePath))
	{
		UE_LOG(LogTemp, Display, TEXT("[S&M] %s already exists; leaving it alone."), *PackagePath);
		return 0;
	}

	UPackage* Package = CreatePackage(*PackagePath);
	if (!Package)
	{
		UE_LOG(LogTemp, Error, TEXT("[S&M] Could not create package %s"), *PackagePath);
		return 1;
	}

	UObject* Experience = NewObject<UObject>(Package, ExperienceClass, *AssetName,
		RF_Public | RF_Standalone | RF_Transactional);
	if (!Experience)
	{
		UE_LOG(LogTemp, Error, TEXT("[S&M] Could not construct the Experience object."));
		return 1;
	}

	// GameFeaturesToEnable is a TArray<FString> of plugin names. Set it through
	// the property system so this keeps working if Lyra reorganises its headers.
	if (FArrayProperty* Prop = FindFProperty<FArrayProperty>(ExperienceClass, TEXT("GameFeaturesToEnable")))
	{
		FScriptArrayHelper Helper(Prop, Prop->ContainerPtrToValuePtr<void>(Experience));
		if (FStrProperty* Inner = CastField<FStrProperty>(Prop->Inner))
		{
			const int32 Index = Helper.AddValue();
			Inner->SetPropertyValue(Helper.GetRawPtr(Index), TEXT("SMSubstrate"));
			UE_LOG(LogTemp, Display, TEXT("[S&M] GameFeaturesToEnable += SMSubstrate"));
		}
		else
		{
			UE_LOG(LogTemp, Error, TEXT("[S&M] GameFeaturesToEnable is not an array of strings in this Lyra version."));
			return 1;
		}
	}
	else
	{
		UE_LOG(LogTemp, Error, TEXT("[S&M] ULyraExperienceDefinition has no GameFeaturesToEnable property."));
		return 1;
	}

	Experience->MarkPackageDirty();
	FAssetRegistryModule::AssetCreated(Experience);

	FSavePackageArgs SaveArgs;
	SaveArgs.TopLevelFlags = RF_Public | RF_Standalone;
	SaveArgs.SaveFlags = SAVE_NoError;

	const FString FileName = FPackageName::LongPackageNameToFilename(PackagePath, FPackageName::GetAssetPackageExtension());
	if (!UPackage::SavePackage(Package, Experience, *FileName, SaveArgs))
	{
		UE_LOG(LogTemp, Error, TEXT("[S&M] Failed to save %s"), *FileName);
		return 1;
	}

	UE_LOG(LogTemp, Display, TEXT("[S&M] Created %s — the Experience that names SMSubstrate."), *FileName);
	return 0;
}
