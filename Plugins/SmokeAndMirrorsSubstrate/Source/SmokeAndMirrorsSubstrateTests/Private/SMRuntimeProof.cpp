// Copyright Smoke & Mirrors.
//
// THE UNREAL RUNTIME PROOF.
//
// Not source validity — the header lint and the C++/JS parity harness already
// cover that, on every push, without an engine. These prove BEHAVIOUR: that the
// substrate is alive inside Lyra, brought up by Lyra's own activation path,
// reading the same canonical data the browser reads, and persisting.
//
// The invariants checked here are deliberately the same ones
// tests/substrate.test.mjs checks in JavaScript, so the two runtimes cannot
// quietly diverge.
//
//   UnrealEditor-Cmd Lyra.uproject -ExecCmds="Automation RunTests SmokeAndMirrors" \
//     -unattended -nopause -nullrhi -testexit="Automation Test Queue Empty"

#include "Misc/AutomationTest.h"

#if WITH_DEV_AUTOMATION_TESTS

#include "SMColor.h"
#include "SMColorMath.h"
#include "SMMaterial.h"
#include "SMGeometry.h"
#include "SMWorld.h"
#include "SMWorldSubsystem.h"

#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
#include "GameFeaturesSubsystem.h"
#include "Interfaces/IPluginManager.h"
#include "Misc/EngineVersion.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "UObject/Package.h"

namespace SMProof
{
	/** The four anchors, as the owner specified them (Law 14). */
	struct FAnchor { const TCHAR* Token; const TCHAR* Hex; };
	static const FAnchor Anchors[] = {
		{ TEXT("Ambient.DeepBlue"),    TEXT("#081052") },
		{ TEXT("Discovery.NeonGreen"), TEXT("#72FF18") },
		{ TEXT("Ambient.RoyalBlue"),   TEXT("#4000FF") },
		{ TEXT("Warm.Amber"),          TEXT("#FF8A00") },
	};

	static FString ToHex(const FLinearColor& C)
	{
		char Buf[9];
		SM::LinearToHex(SM::FLin{ C.R, C.G, C.B }, Buf);
		return FString(ANSI_TO_TCHAR(Buf));
	}

	/** The live subsystem, or null. Never constructs one — that is the point. */
	static USMWorldSubsystem* FindLiveSubsystem()
	{
		if (!GEngine) { return nullptr; }
		for (const FWorldContext& Ctx : GEngine->GetWorldContexts())
		{
			if (UGameInstance* GI = Ctx.OwningGameInstance)
			{
				if (USMWorldSubsystem* S = GI->GetSubsystem<USMWorldSubsystem>()) { return S; }
			}
		}
		return nullptr;
	}

	static FString DataDir() { return FPaths::Combine(FPaths::ProjectDir(), TEXT("data")); }
}

// =====================================================================
// 1. UE 5.3 / LYRA LOAD
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMEngineVersionTest,
	"SmokeAndMirrors.Runtime.EngineIsExactlyThePinnedVersion",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FSMEngineVersionTest::RunTest(const FString&)
{
	// D2 pins the engine at 5.3. Building against anything else is a silent
	// change to a pinned owner decision, so it fails here rather than producing
	// a superficially successful build.
	const FEngineVersion& V = FEngineVersion::Current();
	TestEqual(TEXT("engine major version"), (int32)V.GetMajor(), 5);
	TestEqual(TEXT("engine minor version — D2 pins 5.3, and 5.8 is not a substitute"),
		(int32)V.GetMinor(), 3);

	// And the project agrees with the engine it is running on.
	FString Uproject;
	const FString Path = FPaths::Combine(FPaths::ProjectDir(), TEXT("Lyra.uproject"));
	if (TestTrue(TEXT("Lyra.uproject is readable"), FFileHelper::LoadFileToString(Uproject, *Path)))
	{
		TestTrue(TEXT("the project pins EngineAssociation 5.3"), Uproject.Contains(TEXT("\"5.3\"")));
	}
	return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMPluginStateTest,
	"SmokeAndMirrors.Runtime.RetainedIsNotActivated",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FSMPluginStateTest::RunTest(const FString&)
{
	// LAW 16, checked in the real runtime rather than in a .uplugin diff.
	const TSharedPtr<IPlugin> Substrate = IPluginManager::Get().FindPlugin(TEXT("SmokeAndMirrorsSubstrate"));
	TestTrue(TEXT("the substrate plugin is discovered by the engine"), Substrate.IsValid());

	const TSharedPtr<IPlugin> Feature = IPluginManager::Get().FindPlugin(TEXT("SMSubstrate"));
	if (TestTrue(TEXT("the SMSubstrate Game Feature is discovered by the engine"), Feature.IsValid()))
	{
		const FPluginDescriptor& D = Feature->GetDescriptor();
		TestFalse(TEXT("the Game Feature does not ship enabled — retained is not activated"),
			D.bEnabledByDefault);
		TestTrue(TEXT("the Game Feature is explicitly loaded"), D.bExplicitlyLoaded);
	}
	return true;
}

// =====================================================================
// 2. EXPERIENCE ACTIVATION — the subsystem must exist BECAUSE of the
//    Game Feature path, not because a test built one.
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMActivationProvenanceTest,
	"SmokeAndMirrors.Runtime.ActivatedByTheGameFeaturePath",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::ProductFilter)

bool FSMActivationProvenanceTest::RunTest(const FString&)
{
	USMWorldSubsystem* Live = SMProof::FindLiveSubsystem();

	if (!Live)
	{
		// A skip here would be a false green: the whole point of this test is
		// that the Lyra path ran. No game instance means it did not.
		AddError(TEXT("No live USMWorldSubsystem. The substrate was not brought up by a "
			"game instance, so the Lyra Game Feature path did not execute. This is a "
			"failure, not a skip — run with a map so a GameInstance exists."));
		return false;
	}

	// THE ASSERTION THAT MATTERS. Set only by
	// USMGameFeatureAction_ActivateSubstrate::OnGameFeatureActivating.
	TestTrue(TEXT("the subsystem was populated by the Game Feature action, not by a test"),
		Live->WasActivatedByGameFeature());

	USMWorldState* World = Live->GetWorldState();
	if (!TestNotNull(TEXT("the activation produced a world state"), World)) { return false; }

	TestEqual(TEXT("the anchor is the complex"), World->Anchor.RegionId, FName(TEXT("complex")));
	TestNotNull(TEXT("the complex is in the canonical model"), World->FindRegion(TEXT("complex")));

	// Domains were DECLARED by the activation, including the dormant ones.
	TestTrue(TEXT("the activation declared domains"), World->Domains.Num() > 0);
	for (const FSMDomain& D : World->Domains)
	{
		TestTrue(FString::Printf(TEXT("domain %s is present from the first frame"), *D.Id.ToString()),
			D.bPresentFromFirstFrame);
	}
	const bool bHasDormant = World->Domains.ContainsByPredicate(
		[](const FSMDomain& D) { return D.State == TEXT("dormant"); });
	TestTrue(TEXT("dormant domains exist and are not merely absent (Laws 2, 3)"), bHasDormant);

	TArray<FString> Errors;
	TestTrue(TEXT("the activated world satisfies every invariant"), World->Validate(Errors));
	for (const FString& E : Errors) { AddError(E); }
	return true;
}

// =====================================================================
// 3. CANONICAL DATA — the same /data the Preview and the JS tests read.
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMCanonicalDataTest,
	"SmokeAndMirrors.Runtime.CanonicalDataLoadsAndAnchorsSurvive",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FSMCanonicalDataTest::RunTest(const FString&)
{
	const FString Dir = SMProof::DataDir();
	TestTrue(TEXT("data/palette.json exists"),
		FPaths::FileExists(FPaths::Combine(Dir, TEXT("palette.json"))));

	// Load through the same call the Game Feature action uses.
	UGameInstance* GI = nullptr;
	for (const FWorldContext& Ctx : GEngine->GetWorldContexts()) { if (Ctx.OwningGameInstance) { GI = Ctx.OwningGameInstance; break; } }

	if (GI)
	{
		USMWorldSubsystem* S = GI->GetSubsystem<USMWorldSubsystem>();
		if (TestNotNull(TEXT("the subsystem exists"), S))
		{
			TestTrue(TEXT("canonical data loads"), S->LoadCanonicalData(Dir));
			TestTrue(TEXT("the substrate reports ready"), S->IsSubstrateReady());
		}
	}

	// LAW 14, through the engine's own resolution path.
	for (const SMProof::FAnchor& A : SMProof::Anchors)
	{
		const FSMColor C = USMColorLibrary::ResolveToken(FName(A.Token));
		if (TestTrue(FString::Printf(TEXT("token %s resolves"), A.Token), C.IsResolved()))
		{
			TestEqual(FString::Printf(TEXT("%s is exactly %s"), A.Token, A.Hex),
				SMProof::ToHex(C.Linear).ToLower(), FString(A.Hex).ToLower());
		}
	}

	// Divergence check: the engine and the JavaScript must agree on the anchors.
	// data/palette.json is the single source both read, so a mismatch here means
	// one of the two runtimes is transforming a value it should only be reading.
	FString PaletteText;
	if (FFileHelper::LoadFileToString(PaletteText, *FPaths::Combine(Dir, TEXT("palette.json"))))
	{
		for (const SMProof::FAnchor& A : SMProof::Anchors)
		{
			TestTrue(FString::Printf(TEXT("data/palette.json still contains %s"), A.Hex),
				PaletteText.Contains(A.Hex));
		}
		TestTrue(TEXT("there is still no master palette (D3)"),
			PaletteText.Contains(TEXT("\"master_palette\": null")));
	}
	return true;
}

// =====================================================================
// 4 + 5. OPEN CONSTRUCTION, AND THE COLOUR -> MATERIAL -> GEOMETRY ->
//        SPACE CHAIN, WITH SATURATED COLOURS.
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMOpenConstructionRuntimeTest,
	"SmokeAndMirrors.Runtime.OpenByConstructionThroughTheWholeChain",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FSMOpenConstructionRuntimeTest::RunTest(const FString&)
{
	// An identifier that exists nowhere in the repository, by construction: a
	// fresh GUID cannot have been anticipated by any registry, enum, switch or
	// lookup table.
	const FString Nonce = FGuid::NewGuid().ToString(EGuidFormats::Digits);
	const FName NovelKind(*(TEXT("kind_") + Nonce));
	const FName NovelCondition(*(TEXT("cond_") + Nonce));
	const FName NovelForm(*(TEXT("form_") + Nonce));
	const FName NovelDomain(*(TEXT("DOMAIN_") + Nonce.ToUpper()));
	const FName NovelRegion(*(TEXT("region.") + Nonce));

	// --- COLOUR: a kind that did not exist ------------------------------
	USMColorLibrary::RegisterKind(NovelKind, [](const FSMColorSpec& Spec) -> FSMColor
	{
		// Saturated on purpose: this is the path where pow() with a negative
		// base produced NaN and cbrt does not.
		const double L = Spec.Params.GetScalar(TEXT("depth"), 0.5);
		SM::FLin Lin = SM::OklabToLinear(SM::LinearToOklab(SM::FLin{ L, L * 0.05, L * 0.98 }));
		FSMColor Out;
		Out.Linear = FLinearColor((float)Lin.R, (float)Lin.G, (float)Lin.B);
		Out.Luminance = (float)SM::Luminance(Lin);
		return Out;
	});

	FSMColorSpec Spec;
	Spec.Kind = NovelKind;
	Spec.Params.SetScalar(TEXT("depth"), 0.62);

	const FSMColor Novel = USMColorLibrary::ResolveColor(Spec);
	TestTrue(TEXT("a colour kind that did not exist resolves"), Novel.IsResolved());
	TestTrue(TEXT("with finite components"),
		FMath::IsFinite(Novel.Linear.R) && FMath::IsFinite(Novel.Linear.G) && FMath::IsFinite(Novel.Linear.B));
	TestFalse(TEXT("and no NaN on the saturated Oklab round trip"),
		FMath::IsNaN(Novel.Linear.R) || FMath::IsNaN(Novel.Linear.G) || FMath::IsNaN(Novel.Linear.B));

	// Parity: the Oklab round trip must return what went in, to the same
	// tolerance tools/cpp-parity holds the C++ and the JavaScript to.
	for (const SMProof::FAnchor& A : SMProof::Anchors)
	{
		SM::FLin In;
		if (!SM::HexToLinear(TCHAR_TO_UTF8(A.Hex), In)) { continue; }
		const SM::FLin Out = SM::OklabToLinear(SM::LinearToOklab(In));
		TestTrue(FString::Printf(TEXT("%s survives an Oklab round trip within 1e-6"), A.Hex),
			FMath::Abs(Out.R - In.R) < 1e-6 && FMath::Abs(Out.G - In.G) < 1e-6 && FMath::Abs(Out.B - In.B) < 1e-6);
	}

	// --- MATERIAL: a condition that did not exist -----------------------
	USMMaterialLibrary::RegisterCondition(NovelCondition, [](FSMResolvedMaterial& M, float Amt)
	{
		M.Properties.SetScalar(TEXT("roughness"),
			M.Properties.GetScalar(TEXT("roughness"), 0.5) + 0.4 * Amt);
		M.Properties.SetScalar(TEXT("iridescence"),
			M.Properties.GetScalar(TEXT("iridescence"), 0.0) + 0.8 * Amt);
		// Deliberately pushes past 1.0: the resolver must clamp it back into
		// the physically plausible envelope.
		M.Properties.SetScalar(TEXT("transmission"), 4.0);
	});

	FSMMaterialSpec Mat;
	Mat.Id = FName(*(TEXT("mat_") + Nonce));
	Mat.Properties.SetScalar(TEXT("roughness"), 0.28);
	Mat.Properties.SetScalar(TEXT("metalness"), 1.0);
	Mat.ColorSlots.Add(TEXT("base_color"), Spec);
	Mat.Conditions.Add(FSMCondition{ NovelCondition, 0.65f });

	const FSMResolvedMaterial Resolved = USMMaterialLibrary::ResolveMaterial(Mat);
	TestEqual(TEXT("no condition was left unresolved"), Resolved.UnresolvedConditions.Num(), 0);
	TestTrue(TEXT("the novel condition applied"), Resolved.Get(TEXT("iridescence"), 0.0) > 0.0);
	TestTrue(TEXT("and the envelope held: transmission clamped to 1"),
		Resolved.Get(TEXT("transmission"), 9.0) <= 1.0);
	TestTrue(TEXT("the novel colour reached the material"), Resolved.Colors.Contains(TEXT("base_color")));

	// --- GEOMETRY: a form that did not exist ----------------------------
	USMGeometryLibrary::RegisterForm(NovelForm,
		[](const FSMPropertyBag& P, FRandomStream& Rng, TArray<FSMGeometryNode>& Out)
	{
		const int32 N = FMath::Max(2, (int32)P.GetScalar(TEXT("count"), 4.0));
		for (int32 i = 0; i < N; ++i)
		{
			FSMGeometryNode Node;
			Node.Kernel = TEXT("box");
			Node.Size = FVector(0.5, 4.0 - i * 0.3, 1.8);
			// Leaning, so the composition has OBLIQUE area — the thing that
			// separates lit metal from flat panels (VR-002).
			Node.Transform = FTransform(
				FRotator(0.f, Rng.FRandRange(-60.f, 60.f), 18.f + i * 3.f),
				FVector(i * 1.2f, 0.f, 2.f));
			Node.Role = TEXT("novel");
			Out.Add(Node);
		}
	});

	FSMGeometrySpec GeoSpec;
	GeoSpec.Form = NovelForm;
	GeoSpec.Params.SetScalar(TEXT("count"), 5.0);
	GeoSpec.Material = Mat.Id;

	TArray<FSMGeometryNode> Nodes;
	USMGeometryLibrary::Compile(GeoSpec, 70714, Nodes);
	TestEqual(TEXT("the novel form produced geometry"), Nodes.Num(), 5);
	for (const FSMGeometryNode& N : Nodes)
	{
		TestTrue(TEXT("every node is solid"), N.Collision.bSolid);
		TestFalse(TEXT("no node derived collision from visibility (Law 4)"), N.Collision.bDerivedFromVisibility);
		TestEqual(TEXT("the material reached the node"), N.Material, Mat.Id);
	}

	// --- SPACE: the measurements the gates depend on --------------------
	const float Negative = USMGeometryLibrary::NegativeSpace(Nodes);
	TestTrue(TEXT("negative space is measured, finite and in range"),
		FMath::IsFinite(Negative) && Negative >= 0.f && Negative <= 1.f);

	const FSMPlaneOpposition Opp = USMGeometryLibrary::MeasurePlaneOpposition(Nodes, FVector(1, 0, -0.15));
	TestEqual(TEXT("every node was measured"), Opp.Measured, 5);
	TestTrue(TEXT("a leaning composition has oblique area (VR-002)"), Opp.Oblique > 0.f);
	TestTrue(TEXT("the area fractions sum to one"),
		FMath::Abs((Opp.Lit + Opp.Dark + Opp.Oblique) - 1.f) < 1e-3f);

	// An AXIS-ALIGNED composition must have NO oblique area. This is the case
	// the JavaScript gate got wrong first time, so it is asserted in both.
	TArray<FSMGeometryNode> Flat;
	for (int32 i = 0; i < 4; ++i)
	{
		FSMGeometryNode N;
		N.Size = FVector(3, 9, 0.5);
		N.Transform = FTransform(FVector(0, i * 4.f, 0));
		Flat.Add(N);
	}
	TestEqual(TEXT("an axis-aligned composition has zero oblique area"),
		USMGeometryLibrary::MeasurePlaneOpposition(Flat, FVector(1, 0, -0.15)).Oblique, 0.f);

	// --- PERSISTENCE: the novel concept survives a round trip -----------
	USMWorldState* World = NewObject<USMWorldState>(GetTransientPackage());
	World->Anchor.RegionId = TEXT("complex");
	World->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);
	World->GenerateRegion(NovelRegion, TEXT("continental_procedural_world"), 861204);
	World->Domains.Add(FSMDomain{ NovelDomain, TEXT("dormant"), true, true });
	World->RecordLifecycle(NovelRegion, TEXT("inhabited"), TEXT("player"));
	World->Accrete(NovelRegion, TEXT("placement"), TEXT("player"));

	const FString Json = World->ToJson();
	TestTrue(TEXT("the novel domain is in the payload"), Json.Contains(NovelDomain.ToString()));

	USMWorldState* Reloaded = NewObject<USMWorldState>(GetTransientPackage());
	if (TestTrue(TEXT("the payload reloads"), Reloaded->FromJson(Json)))
	{
		const FSMRegion* R = Reloaded->FindRegion(NovelRegion);
		if (TestNotNull(TEXT("the novel region survived"), R))
		{
			TestEqual(TEXT("its seed survived, so geometry re-derives identically"), R->Seed, 861204);
			TestEqual(TEXT("it still knows the way home"), R->AnchorRef, FName(TEXT("complex")));
			TestEqual(TEXT("its accreted history survived"), R->Accretion.Num(), 1);
			TestTrue(TEXT("its lifecycle survived"), R->Lifecycle.Num() >= 2);
		}
		TestTrue(TEXT("a domain nobody anticipated survived a save"),
			Reloaded->Domains.ContainsByPredicate([&](const FSMDomain& D) { return D.Id == NovelDomain; }));
	}
	return true;
}

// =====================================================================
// 6. PERSISTENCE THROUGH THE ACTUAL SAVE PATH
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMPersistenceTest,
	"SmokeAndMirrors.Runtime.PersistenceSurvivesReload",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::ProductFilter)

bool FSMPersistenceTest::RunTest(const FString&)
{
	USMWorldSubsystem* Live = SMProof::FindLiveSubsystem();
	if (!Live)
	{
		AddError(TEXT("No live USMWorldSubsystem, so the real save path cannot be exercised. "
			"This is a failure, not a skip."));
		return false;
	}

	USMWorldState* World = Live->GetWorldState();
	if (!TestNotNull(TEXT("there is a world state"), World)) { return false; }

	const FString Slot = TEXT("automation_") + FGuid::NewGuid().ToString(EGuidFormats::Digits);
	const FName Marker(*(TEXT("mark_") + FGuid::NewGuid().ToString(EGuidFormats::Digits)));

	// MUTATE.
	World->GenerateRegion(Marker, TEXT("external_regions"), 4242);
	World->RecordLifecycle(Marker, TEXT("inhabited"), TEXT("player"));
	World->Accrete(Marker, TEXT("damage"), TEXT("player"));
	const int32 RegionsBefore = World->Regions.Num();

	// SAVE through the real path.
	TestTrue(TEXT("the world saves"), Live->SaveWorld(Slot));
	TestTrue(TEXT("the save file exists on disk"), FPaths::FileExists(Live->GetSavePath(Slot)));

	// Perturb, then RELOAD, and verify the mutation came back.
	World->Regions.Empty();
	TestTrue(TEXT("the world reloads"), Live->LoadWorld(Slot));

	TestEqual(TEXT("every region came back"), World->Regions.Num(), RegionsBefore);
	const FSMRegion* R = World->FindRegion(Marker);
	if (TestNotNull(TEXT("the mutated region came back"), R))
	{
		TestEqual(TEXT("with its seed"), R->Seed, 4242);
		TestEqual(TEXT("with its accreted history"), R->Accretion.Num(), 1);
		TestEqual(TEXT("and its way home"), R->AnchorRef, FName(TEXT("complex")));
	}
	TestNotNull(TEXT("the complex is still in the canonical model after a reload"),
		World->FindRegion(TEXT("complex")));

	// LAW 17: deactivating the feature does not erase the world. The state is
	// on the GameInstance subsystem, so it outlives the feature by construction.
	TestTrue(TEXT("the world state survives independently of the feature"),
		Live->GetWorldState() != nullptr && Live->GetWorldState()->Regions.Num() > 0);

	IFileManager::Get().Delete(*Live->GetSavePath(Slot));
	return true;
}

// =====================================================================
// 7. NEGATIVE TESTS — validation must REJECT, and must not be weakened
//    to make the positive path pass.
// =====================================================================

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMNegativeTest,
	"SmokeAndMirrors.Runtime.InvalidStateIsRejected",
	EAutomationTestFlags::ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FSMNegativeTest::RunTest(const FString&)
{
	USMWorldState* World = NewObject<USMWorldState>(GetTransientPackage());

	// A world with no anchor region is invalid, and Validate must say so.
	TArray<FString> Errors;
	TestFalse(TEXT("a world whose anchor region is missing is rejected"), World->Validate(Errors));
	TestTrue(TEXT("and the rejection names a reason"), Errors.Num() > 0);

	World->Anchor.RegionId = TEXT("complex");
	World->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);
	TestTrue(TEXT("and becomes valid once the complex exists"), World->Validate(Errors));

	// A region outside the complex with no path home is rejected.
	FSMRegion Orphan;
	Orphan.Id = TEXT("orphan");
	Orphan.Scale = TEXT("external_regions");
	World->Regions.Add(Orphan);
	TestFalse(TEXT("a region with no reference back to the anchor is rejected"), World->Validate(Errors));
	World->Regions.Pop();

	// Law 17: a region that unloads when inactive is rejected.
	FSMRegion Unloading;
	Unloading.Id = TEXT("unloading");
	Unloading.AnchorRef = TEXT("complex");
	Unloading.bUnloadedWhenInactive = true;
	World->Regions.Add(Unloading);
	TestFalse(TEXT("a region that unloads when inactive is rejected"), World->Validate(Errors));
	World->Regions.Pop();

	// Law 7 and the anchor invariant, on the LOAD path. Each payload violates
	// exactly one rule; all must be refused.
	USMWorldState* Target = NewObject<USMWorldState>(GetTransientPackage());
	const TCHAR* BadPayloads[] = {
		TEXT("{ not json at all"),
		TEXT("{}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\",\"deprecated\":true},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}]}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\",\"persistent\":false},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}]}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}],\"reset_permitted\":true}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"elsewhere\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}]}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\",\"lifecycle\":[{\"state\":\"abandoned\",\"author\":\"x\",\"terminal\":true}]}]}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}],\"domains\":[{\"id\":\"X\",\"state\":\"active\",\"present_from_first_frame\":false}]}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}],\"progression\":{\"percent_complete\":42}}"),
		TEXT("{\"anchor\":{\"region_id\":\"complex\"},\"regions\":[{\"id\":\"complex\",\"scale\":\"complex\",\"seed\":0,\"anchor_ref\":\"None\"}],\"progression\":{\"escape_is_a_mission\":true}}"),
	};
	for (const TCHAR* Payload : BadPayloads)
	{
		TestFalse(FString::Printf(TEXT("rejected: %.60s..."), Payload), Target->FromJson(Payload));
	}

	// And the positive path still passes, so none of the above was achieved by
	// weakening validation.
	USMWorldState* Good = NewObject<USMWorldState>(GetTransientPackage());
	Good->Anchor.RegionId = TEXT("complex");
	Good->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);
	Good->GenerateRegion(TEXT("outer"), TEXT("external_regions"), 7);
	USMWorldState* RoundTrip = NewObject<USMWorldState>(GetTransientPackage());
	TestTrue(TEXT("a well-formed payload is still accepted"), RoundTrip->FromJson(Good->ToJson()));
	TestEqual(TEXT("and round-trips both regions"), RoundTrip->Regions.Num(), 2);

	// An unregistered colour kind is reported, never crashed on and never a
	// silent black (constitution/07).
	FSMColorSpec Unknown;
	Unknown.Kind = TEXT("kind_that_was_never_registered");
	const FSMColor Fallback = USMColorLibrary::ResolveColor(Unknown);
	TestFalse(TEXT("an unknown colour kind is reported"), Fallback.IsResolved());
	TestEqual(TEXT("and names the gap"), Fallback.Unresolved, Unknown.Kind);
	TestTrue(TEXT("and is not black"), Fallback.Linear.R > 0.f || Fallback.Linear.G > 0.f || Fallback.Linear.B > 0.f);

	return true;
}

#endif // WITH_DEV_AUTOMATION_TESTS
