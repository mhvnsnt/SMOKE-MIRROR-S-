// Copyright Smoke & Mirrors.

#include "SMWorld.h"

FSMRegion* USMWorldState::FindRegion(FName Id)
{
	return Regions.FindByPredicate([Id](const FSMRegion& R) { return R.Id == Id; });
}

FSMRegion USMWorldState::GenerateRegion(FName Id, FName Scale, int32 Seed)
{
	const bool bIsAnchor = (Id == Anchor.RegionId);

	FSMRegion Region;
	Region.Id = Id;
	Region.Scale = Scale;
	Region.Seed = Seed;
	Region.bUnloadedWhenInactive = false;
	Region.bContinuesWhilePlayerElsewhere = true;
	Region.Lifecycle.Add(FSMLifecycleEntry{ TEXT("created"), TEXT("generator"), false });

	// LAW 17 / constitution/23. Every region outside the complex carries the
	// path home. A region with no anchor_ref is a schema error, so this
	// function will not produce one.
	if (!bIsAnchor)
	{
		Region.AnchorRef = Anchor.RegionId;
		Anchor.PhysicalLinks.Add(Id, true);
	}

	Regions.Add(Region);

	if (!bIsAnchor && !Progression.CanReach.Contains(Id))
	{
		Progression.CanReach.Add(Id);
	}

	// Reaching an outer world GIVES the complex roles. It never takes any away:
	// the complex becomes safehouse, headquarters, workshop, storage,
	// experimentation space and return point, and stays all of them.
	if (Scale != TEXT("complex") && !Anchor.Roles.Contains(TEXT("safehouse")))
	{
		for (const TCHAR* Role : { TEXT("safehouse"), TEXT("headquarters"), TEXT("workshop"),
		                           TEXT("storage"), TEXT("experimentation_space"), TEXT("return_point") })
		{
			Anchor.Roles.AddUnique(FName(Role));
		}
	}

	return Region;
}

bool USMWorldState::Validate(TArray<FString>& OutErrors) const
{
	OutErrors.Reset();

	// Mirrors validateWorld() in src/substrate/world.js. The two must agree;
	// where they disagree, the JavaScript is authoritative because it is the
	// implementation tests/substrate.test.mjs exercises.
	if (!Anchor.bPersistent)        { OutErrors.Add(TEXT("anchor.bPersistent must be true")); }
	if (!Anchor.bInCanonicalModel)  { OutErrors.Add(TEXT("anchor.bInCanonicalModel must be true")); }
	if (Anchor.bDeprecated)         { OutErrors.Add(TEXT("anchor.bDeprecated must be false")); }
	if (bResetPermitted)            { OutErrors.Add(TEXT("bResetPermitted must be false (Law 7)")); }
	if (Progression.bEscapeIsAMission) { OutErrors.Add(TEXT("escape may not be a mission (Law 17)")); }

	const bool bAnchorPresent = Regions.ContainsByPredicate(
		[this](const FSMRegion& R) { return R.Id == Anchor.RegionId; });
	if (!bAnchorPresent)
	{
		OutErrors.Add(TEXT("the anchor region is not in the canonical model — the complex is never unloaded"));
	}

	for (const FSMRegion& R : Regions)
	{
		if (R.bUnloadedWhenInactive)
		{
			OutErrors.Add(FString::Printf(TEXT("region %s may not be unloaded when inactive"), *R.Id.ToString()));
		}
		if (!R.bContinuesWhilePlayerElsewhere)
		{
			OutErrors.Add(FString::Printf(TEXT("region %s must continue while the player is elsewhere"), *R.Id.ToString()));
		}
		if (R.Id != Anchor.RegionId)
		{
			if (R.AnchorRef.IsNone())
			{
				OutErrors.Add(FString::Printf(TEXT("region %s has no persistent reference back to the anchor"), *R.Id.ToString()));
			}
			const bool* Link = Anchor.PhysicalLinks.Find(R.Id);
			if (!Link || !*Link)
			{
				OutErrors.Add(FString::Printf(TEXT("region %s has no physical bidirectional link to the anchor"), *R.Id.ToString()));
			}
		}
		for (const FSMLifecycleEntry& L : R.Lifecycle)
		{
			if (L.bTerminal)
			{
				OutErrors.Add(FString::Printf(TEXT("region %s lifecycle state %s is marked terminal (Law 17)"),
					*R.Id.ToString(), *L.State.ToString()));
			}
		}
	}

	for (const FSMDomain& D : Domains)
	{
		if (!D.bPresentFromFirstFrame)
		{
			OutErrors.Add(FString::Printf(TEXT("domain %s must be present from the first frame"), *D.Id.ToString()));
		}
		if (!D.bAdditive)
		{
			OutErrors.Add(FString::Printf(TEXT("domain %s must be additive"), *D.Id.ToString()));
		}
	}

	return OutErrors.Num() == 0;
}
