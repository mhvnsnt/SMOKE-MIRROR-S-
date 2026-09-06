// Copyright Smoke & Mirrors.

using UnrealBuildTool;

public class SmokeAndMirrorsSubstrateTests : ModuleRules
{
	public SmokeAndMirrorsSubstrateTests(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		// An EDITOR module, so it may depend on UnrealEd and the automation
		// helpers. The runtime module must not: a Runtime module depending on
		// UnrealEd would not package, and Law 8 keeps the substrate free of
		// tooling it does not need.
		PublicDependencyModuleNames.AddRange(new string[]
		{
			"Core",
			"CoreUObject",
			"Engine",
			"SmokeAndMirrorsSubstrate",
		});

		PrivateDependencyModuleNames.AddRange(new string[]
		{
			"GameFeatures",
			"Projects",
			"Json",
			"JsonUtilities",
		});

		if (Target.bBuildEditor)
		{
			PrivateDependencyModuleNames.AddRange(new string[] { "UnrealEd", "AssetRegistry" });
		}
	}
}
