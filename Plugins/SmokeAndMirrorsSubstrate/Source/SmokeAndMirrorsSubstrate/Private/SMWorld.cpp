// Copyright Smoke & Mirrors.

#include "SMWorld.h"

#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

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

// ------------------------------------------------------------ persistence

void USMWorldState::RecordLifecycle(FName RegionId, FName State, FName Author)
{
	if (FSMRegion* R = FindRegion(RegionId))
	{
		R->Lifecycle.Add(FSMLifecycleEntry{ State, Author, false });   // never terminal
	}
}

void USMWorldState::Accrete(FName RegionId, FName Kind, FName Author)
{
	if (FSMRegion* R = FindRegion(RegionId))
	{
		FSMAccretion A;
		A.Kind = Kind;
		A.Author = Author;
		A.bLabelledByGame = false;   // the player authors meaning; the world never names it
		R->Accretion.Add(A);
	}
}

FString USMWorldState::ToJson() const
{
	const TSharedRef<FJsonObject> Root = MakeShared<FJsonObject>();

	const TSharedRef<FJsonObject> AnchorObj = MakeShared<FJsonObject>();
	AnchorObj->SetStringField(TEXT("region_id"), Anchor.RegionId.ToString());
	AnchorObj->SetBoolField(TEXT("persistent"), Anchor.bPersistent);
	AnchorObj->SetBoolField(TEXT("in_canonical_model"), Anchor.bInCanonicalModel);
	AnchorObj->SetBoolField(TEXT("deprecated"), Anchor.bDeprecated);
	{
		TArray<TSharedPtr<FJsonValue>> Roles;
		for (const FName& R : Anchor.Roles) { Roles.Add(MakeShared<FJsonValueString>(R.ToString())); }
		AnchorObj->SetArrayField(TEXT("roles"), Roles);

		TArray<TSharedPtr<FJsonValue>> Links;
		for (const TPair<FName, bool>& L : Anchor.PhysicalLinks)
		{
			const TSharedRef<FJsonObject> Link = MakeShared<FJsonObject>();
			Link->SetStringField(TEXT("to_region"), L.Key.ToString());
			Link->SetBoolField(TEXT("physical"), L.Value);
			Links.Add(MakeShared<FJsonValueObject>(Link));
		}
		AnchorObj->SetArrayField(TEXT("bidirectional_links"), Links);
	}
	Root->SetObjectField(TEXT("anchor"), AnchorObj);

	TArray<TSharedPtr<FJsonValue>> RegionArr;
	for (const FSMRegion& R : Regions)
	{
		const TSharedRef<FJsonObject> Obj = MakeShared<FJsonObject>();
		Obj->SetStringField(TEXT("id"), R.Id.ToString());
		Obj->SetStringField(TEXT("scale"), R.Scale.ToString());
		Obj->SetNumberField(TEXT("seed"), R.Seed);
		Obj->SetStringField(TEXT("anchor_ref"), R.AnchorRef.ToString());
		Obj->SetBoolField(TEXT("unloaded_when_inactive"), R.bUnloadedWhenInactive);
		Obj->SetBoolField(TEXT("continues_while_player_elsewhere"), R.bContinuesWhilePlayerElsewhere);

		TArray<TSharedPtr<FJsonValue>> Life;
		for (const FSMLifecycleEntry& L : R.Lifecycle)
		{
			const TSharedRef<FJsonObject> E = MakeShared<FJsonObject>();
			E->SetStringField(TEXT("state"), L.State.ToString());
			E->SetStringField(TEXT("author"), L.Author.ToString());
			E->SetBoolField(TEXT("terminal"), L.bTerminal);
			Life.Add(MakeShared<FJsonValueObject>(E));
		}
		Obj->SetArrayField(TEXT("lifecycle"), Life);

		TArray<TSharedPtr<FJsonValue>> Acc;
		for (const FSMAccretion& A : R.Accretion)
		{
			const TSharedRef<FJsonObject> E = MakeShared<FJsonObject>();
			E->SetStringField(TEXT("kind"), A.Kind.ToString());
			E->SetStringField(TEXT("author"), A.Author.ToString());
			E->SetBoolField(TEXT("labelled_by_game"), A.bLabelledByGame);
			Acc.Add(MakeShared<FJsonValueObject>(E));
		}
		Obj->SetArrayField(TEXT("accretion"), Acc);

		RegionArr.Add(MakeShared<FJsonValueObject>(Obj));
	}
	Root->SetArrayField(TEXT("regions"), RegionArr);

	TArray<TSharedPtr<FJsonValue>> DomainArr;
	for (const FSMDomain& D : Domains)
	{
		const TSharedRef<FJsonObject> Obj = MakeShared<FJsonObject>();
		Obj->SetStringField(TEXT("id"), D.Id.ToString());
		Obj->SetStringField(TEXT("state"), D.State.ToString());
		Obj->SetBoolField(TEXT("present_from_first_frame"), D.bPresentFromFirstFrame);
		DomainArr.Add(MakeShared<FJsonValueObject>(Obj));
	}
	Root->SetArrayField(TEXT("domains"), DomainArr);

	const TSharedRef<FJsonObject> Prog = MakeShared<FJsonObject>();
	auto Names = [](const TArray<FName>& In)
	{
		TArray<TSharedPtr<FJsonValue>> Out;
		for (const FName& N : In) { Out.Add(MakeShared<FJsonValueString>(N.ToString())); }
		return Out;
	};
	Prog->SetArrayField(TEXT("knows"), Names(Progression.Knows));
	Prog->SetArrayField(TEXT("can_do"), Names(Progression.CanDo));
	Prog->SetArrayField(TEXT("can_reach"), Names(Progression.CanReach));
	Prog->SetBoolField(TEXT("escape_is_a_mission"), Progression.bEscapeIsAMission);
	Root->SetObjectField(TEXT("progression"), Prog);

	Root->SetBoolField(TEXT("reset_permitted"), bResetPermitted);   // Law 7

	FString Out;
	const TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Out);
	FJsonSerializer::Serialize(Root, Writer);
	return Out;
}

bool USMWorldState::FromJson(const FString& Json)
{
	TSharedPtr<FJsonObject> Root;
	const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Json);
	if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid())
	{
		return false;
	}

	// Build into locals first. A malformed payload must leave the live world
	// untouched rather than half-applied.
	FSMAnchor NewAnchor;
	TArray<FSMRegion> NewRegions;
	TArray<FSMDomain> NewDomains;
	FSMProgression NewProgression;

	const TSharedPtr<FJsonObject>* AnchorObj = nullptr;
	if (!Root->TryGetObjectField(TEXT("anchor"), AnchorObj)) { return false; }

	FString RegionId;
	if (!(*AnchorObj)->TryGetStringField(TEXT("region_id"), RegionId) || RegionId.IsEmpty()) { return false; }
	NewAnchor.RegionId = FName(*RegionId);

	// The anchor invariant is enforced on LOAD as well as at runtime. A save
	// that claims the complex was deprecated is rejected, not honoured.
	if ((*AnchorObj)->HasField(TEXT("deprecated")) && (*AnchorObj)->GetBoolField(TEXT("deprecated"))) { return false; }
	if ((*AnchorObj)->HasField(TEXT("persistent")) && !(*AnchorObj)->GetBoolField(TEXT("persistent"))) { return false; }

	const TArray<TSharedPtr<FJsonValue>>* RolesArr = nullptr;
	if ((*AnchorObj)->TryGetArrayField(TEXT("roles"), RolesArr))
	{
		for (const TSharedPtr<FJsonValue>& V : *RolesArr) { NewAnchor.Roles.AddUnique(FName(*V->AsString())); }
	}
	const TArray<TSharedPtr<FJsonValue>>* LinksArr = nullptr;
	if ((*AnchorObj)->TryGetArrayField(TEXT("bidirectional_links"), LinksArr))
	{
		for (const TSharedPtr<FJsonValue>& V : *LinksArr)
		{
			const TSharedPtr<FJsonObject> L = V->AsObject();
			if (L.IsValid()) { NewAnchor.PhysicalLinks.Add(FName(*L->GetStringField(TEXT("to_region"))), L->GetBoolField(TEXT("physical"))); }
		}
	}

	const TArray<TSharedPtr<FJsonValue>>* RegionArr = nullptr;
	if (Root->TryGetArrayField(TEXT("regions"), RegionArr))
	{
		for (const TSharedPtr<FJsonValue>& V : *RegionArr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			if (!O.IsValid()) { continue; }

			FSMRegion R;
			R.Id = FName(*O->GetStringField(TEXT("id")));
			R.Scale = FName(*O->GetStringField(TEXT("scale")));
			R.Seed = (int32)O->GetNumberField(TEXT("seed"));
			const FString Ref = O->GetStringField(TEXT("anchor_ref"));
			R.AnchorRef = Ref == TEXT("None") ? FName() : FName(*Ref);
			R.bUnloadedWhenInactive = false;          // may only ever be false
			R.bContinuesWhilePlayerElsewhere = true;  // may only ever be true

			const TArray<TSharedPtr<FJsonValue>>* LifeArr = nullptr;
			if (O->TryGetArrayField(TEXT("lifecycle"), LifeArr))
			{
				for (const TSharedPtr<FJsonValue>& LV : *LifeArr)
				{
					const TSharedPtr<FJsonObject> L = LV->AsObject();
					if (!L.IsValid()) { continue; }
					// Law 17: a terminal lifecycle state in a payload is rejected.
					if (L->HasField(TEXT("terminal")) && L->GetBoolField(TEXT("terminal"))) { return false; }
					R.Lifecycle.Add(FSMLifecycleEntry{
						FName(*L->GetStringField(TEXT("state"))),
						FName(*L->GetStringField(TEXT("author"))), false });
				}
			}

			const TArray<TSharedPtr<FJsonValue>>* AccArr = nullptr;
			if (O->TryGetArrayField(TEXT("accretion"), AccArr))
			{
				for (const TSharedPtr<FJsonValue>& AV : *AccArr)
				{
					const TSharedPtr<FJsonObject> A = AV->AsObject();
					if (!A.IsValid()) { continue; }
					FSMAccretion Entry;
					Entry.Kind = FName(*A->GetStringField(TEXT("kind")));
					Entry.Author = FName(*A->GetStringField(TEXT("author")));
					Entry.bLabelledByGame = false;
					R.Accretion.Add(Entry);
				}
			}
			NewRegions.Add(R);
		}
	}

	const TArray<TSharedPtr<FJsonValue>>* DomainArr = nullptr;
	if (Root->TryGetArrayField(TEXT("domains"), DomainArr))
	{
		for (const TSharedPtr<FJsonValue>& V : *DomainArr)
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			if (!O.IsValid()) { continue; }
			// A save asserting a domain was NOT present from the first frame is
			// a save from a universe that acquires domains. Reject it.
			if (O->HasField(TEXT("present_from_first_frame"))
				&& !O->GetBoolField(TEXT("present_from_first_frame"))) { return false; }
			FSMDomain D;
			D.Id = FName(*O->GetStringField(TEXT("id")));
			D.State = FName(*O->GetStringField(TEXT("state")));
			D.bPresentFromFirstFrame = true;
			D.bAdditive = true;
			NewDomains.Add(D);
		}
	}

	const TSharedPtr<FJsonObject>* ProgObj = nullptr;
	if (Root->TryGetObjectField(TEXT("progression"), ProgObj))
	{
		// Law 17: progression records knowledge and access, never completion.
		if ((*ProgObj)->HasField(TEXT("percent_complete"))
			|| (*ProgObj)->HasField(TEXT("completed_locations"))) { return false; }
		if ((*ProgObj)->HasField(TEXT("escape_is_a_mission"))
			&& (*ProgObj)->GetBoolField(TEXT("escape_is_a_mission"))) { return false; }

		auto ReadNames = [&](const TCHAR* Field, TArray<FName>& Out)
		{
			const TArray<TSharedPtr<FJsonValue>>* Arr = nullptr;
			if ((*ProgObj)->TryGetArrayField(Field, Arr))
			{
				for (const TSharedPtr<FJsonValue>& V : *Arr) { Out.AddUnique(FName(*V->AsString())); }
			}
		};
		ReadNames(TEXT("knows"), NewProgression.Knows);
		ReadNames(TEXT("can_do"), NewProgression.CanDo);
		ReadNames(TEXT("can_reach"), NewProgression.CanReach);
	}

	if (Root->HasField(TEXT("reset_permitted")) && Root->GetBoolField(TEXT("reset_permitted")))
	{
		return false;   // Law 7
	}

	// The anchor region must be in the payload. A save that lost the complex is
	// not a save of this world.
	if (!NewRegions.ContainsByPredicate([&](const FSMRegion& R) { return R.Id == NewAnchor.RegionId; }))
	{
		return false;
	}

	Anchor = MoveTemp(NewAnchor);
	Regions = MoveTemp(NewRegions);
	Domains = MoveTemp(NewDomains);
	Progression = MoveTemp(NewProgression);

	TArray<FString> Errors;
	return Validate(Errors);
}
