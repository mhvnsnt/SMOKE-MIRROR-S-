// Copyright Smoke & Mirrors.

using UnrealBuildTool;

public class SMSubstrateRuntime : ModuleRules
{
	public SMSubstrateRuntime(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		PublicDependencyModuleNames.AddRange(new string[]
		{
			"Core",
			"CoreUObject",
			"Engine",
			"GameFeatures",
			"ModularGameplay",
			"SmokeAndMirrorsSubstrate",
		});
	}
}
