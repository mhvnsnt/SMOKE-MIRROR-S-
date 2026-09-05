// Copyright Smoke & Mirrors.

using UnrealBuildTool;

public class SmokeAndMirrorsSubstrate : ModuleRules
{
	public SmokeAndMirrorsSubstrate(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		// Deliberately minimal. The substrate is data and pure functions; it
		// must not acquire a dependency on the renderer, because Law 8 says
		// gameplay correctness never depends on it.
		PublicDependencyModuleNames.AddRange(new string[]
		{
			"Core",
			"CoreUObject",
			"Engine",
			"GameplayTags",
		});

		PrivateDependencyModuleNames.AddRange(new string[]
		{
			"Json",
			"JsonUtilities",
		});
	}
}
