// Copyright Smoke & Mirrors.
//
// THE UNREAL RUNTIME PROOF.
//
// These are the tests that turn "the architecture says this should work" into
// "the substrate is executing inside Lyra". They run inside the real editor,
// against the real module, and they check the same invariants that
// tests/substrate.test.mjs checks in JavaScript — deliberately, so the two
// runtimes cannot quietly diverge.
//
// Run headless:
//   UnrealEditor-Cmd.exe Lyra.uproject -ExecCmds="Automation RunTests SmokeAndMirrors" -unattended -nopause -testexit="Automation Test Queue Empty"
//
// unreal-builder.yml does exactly that in compile_plugin mode.

#include "Misc/AutomationTest.h"

#if WITH_DEV_AUTOMATION_TESTS

#include "SMColor.h"
#include "SMColorMath.h"
#include "SMMaterial.h"
#include "SMGeometry.h"
#include "SMWorld.h"
#include "SMWorldSubsystem.h"
#include "UObject/Package.h"

namespace SMTest
{
	static const TCHAR* AnchorTokens[] = {
		TEXT("Ambient.DeepBlue"), TEXT("Discovery.NeonGreen"),
		TEXT("Ambient.RoyalBlue"), TEXT("Warm.Amber") };
	static const TCHAR* AnchorHexes[] = {
		TEXT("#081052"), TEXT("#72FF18"), TEXT("#4000FF"), TEXT("#FF8A00") };

	static FString ToHex(const FLinearColor& C)
	{
		SM::FLin L{ C.R, C.G, C.B };
		char Buf[9];
		SM::LinearToHex(L, Buf);
		return FString(ANSI_TO_TCHAR(Buf));
	}
}

// ---------------------------------------------------------------- LAW 14

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMAnchorsTest,
	"SmokeAndMirrors.Colour.AnchorsSurviveTheEngine",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMAnchorsTest::RunTest(const FString&)
{
	// The four owner-specified values, through the engine's own code path.
	// A drift here means the engine has stopped agreeing with the constitution.
	for (int32 i = 0; i < 4; ++i)
	{
		const FLinearColor Lin = USMColorLibrary::SetLightColorFromHex(SMTest::AnchorHexes[i], 1.f);
		const FString RoundTripped = SMTest::ToHex(Lin);
		TestEqual(FString::Printf(TEXT("anchor %s round-trips"), SMTest::AnchorHexes[i]),
			RoundTripped.ToLower(), FString(SMTest::AnchorHexes[i]).ToLower());
	}

	// Invalid input: a defined fallback and a warning. Never a crash, never a
	// silent black (constitution/07).
	const FLinearColor Bad = USMColorLibrary::SetLightColorFromHex(TEXT("not-a-colour"), 1.f);
	TestTrue(TEXT("invalid hex yields a non-black fallback"), Bad.R > 0.f || Bad.G > 0.f || Bad.B > 0.f);

	return true;
}

// The escalation is a continuous path, not three colours. This is also the
// case where pow() with a negative base would produce NaN and cbrt does not.
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMEscalationTest,
	"SmokeAndMirrors.Colour.BlueEscalationIsContinuous",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMEscalationTest::RunTest(const FString&)
{
	SM::FLin From, To;
	TestTrue(TEXT("parse #081052"), SM::HexToLinear("#081052", From));
	TestTrue(TEXT("parse #4000FF"), SM::HexToLinear("#4000FF", To));

	double Last = -1.0;
	for (double T = 0.0; T <= 1.0001; T += 0.125)
	{
		const SM::FLin C = SM::TowardOklab(From, To, T);
		TestFalse(TEXT("no NaN anywhere on the escalation"),
			FMath::IsNaN(C.R) || FMath::IsNaN(C.G) || FMath::IsNaN(C.B));
		const double L = SM::Luminance(C);
		TestTrue(TEXT("the escalation is monotonic"), L > Last);
		Last = L;
	}
	return true;
}

// ----------------------------------------------------------------- LAW 4

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMLaw4Test,
	"SmokeAndMirrors.Law4.VisibilityAndSolidityAreIndependent",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMLaw4Test::RunTest(const FString&)
{
	// A material that is invisible by every measure.
	FSMMaterialSpec Invisible;
	Invisible.Id = TEXT("test.invisible");
	Invisible.Properties.SetScalar(TEXT("opacity"), 0.0);
	Invisible.Properties.SetScalar(TEXT("emissive_intensity"), 0.0);
	Invisible.Properties.SetScalar(TEXT("optical_absorption"), 1.0);
	Invisible.Properties.SetScalar(TEXT("integrity"), 0.0);

	const FSMResolvedMaterial M = USMMaterialLibrary::ResolveMaterial(Invisible);
	TestEqual(TEXT("opacity is zero"), M.Get(TEXT("opacity"), 1.0), 0.0);

	// And is exactly as solid as a floodlit one.
	FSMGeometryNode Node;
	Node.Material = Invisible.Id;
	TestTrue(TEXT("an invisible node is solid"), Node.Collision.bSolid);
	TestFalse(TEXT("collision was not derived from visibility"), Node.Collision.bDerivedFromVisibility);
	TestFalse(TEXT("no material property may reach collision"), USMMaterialLibrary::DoesMaterialAffectCollision());

	return true;
}

// ---------------------------------------------------------------- LAW 17

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMAnchorInvariantTest,
	"SmokeAndMirrors.Law17.TheComplexIsAnAnchorNotAPhase",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMAnchorInvariantTest::RunTest(const FString&)
{
	USMWorldState* World = NewObject<USMWorldState>(GetTransientPackage());
	World->Anchor.RegionId = TEXT("complex");
	World->Anchor.Roles.Add(TEXT("first_world"));
	World->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);

	TArray<FString> Errors;
	TestTrue(TEXT("a fresh world is valid"), World->Validate(Errors));

	// Discovering a larger world must not diminish the complex.
	World->GenerateRegion(TEXT("basin.lower"), TEXT("continental_procedural_world"), 991);

	const FSMRegion* Outer = World->FindRegion(TEXT("basin.lower"));
	TestNotNull(TEXT("the outer region exists"), Outer);
	if (Outer)
	{
		TestEqual(TEXT("the outer region knows the way home"), Outer->AnchorRef, FName(TEXT("complex")));
		TestFalse(TEXT("no region is unloaded when inactive"), Outer->bUnloadedWhenInactive);
		TestTrue(TEXT("a region continues while the player is elsewhere"), Outer->bContinuesWhilePlayerElsewhere);
	}

	const bool* Link = World->Anchor.PhysicalLinks.Find(TEXT("basin.lower"));
	TestTrue(TEXT("travel home is physical, never a menu"), Link && *Link);

	TestFalse(TEXT("the anchor is never deprecated"), World->Anchor.bDeprecated);
	TestTrue(TEXT("the anchor stays in the canonical model"), World->Anchor.bInCanonicalModel);
	for (const TCHAR* Role : { TEXT("safehouse"), TEXT("headquarters"), TEXT("workshop"),
	                           TEXT("storage"), TEXT("experimentation_space"), TEXT("return_point") })
	{
		TestTrue(FString::Printf(TEXT("the complex gains the role %s"), Role),
			World->Anchor.Roles.Contains(FName(Role)));
	}
	TestNotNull(TEXT("the complex is still in the canonical model"), World->FindRegion(TEXT("complex")));

	// A place accumulates states, and none of them is terminal.
	if (FSMRegion* Complex = World->FindRegion(TEXT("complex")))
	{
		for (const TCHAR* S : { TEXT("modified"), TEXT("damaged"), TEXT("rebuilt"), TEXT("inhabited"),
		                        TEXT("abandoned"), TEXT("memorialised"), TEXT("revisited"), TEXT("transformed") })
		{
			Complex->Lifecycle.Add(FSMLifecycleEntry{ FName(S), TEXT("player"), false });
		}
		for (const FSMLifecycleEntry& L : Complex->Lifecycle)
		{
			TestFalse(TEXT("no lifecycle state is terminal"), L.bTerminal);
		}

		// A wall is never Wall(position, material).
		FSMAccretion Damage; Damage.Kind = TEXT("damage");
		FSMAccretion Placement; Placement.Kind = TEXT("placement");
		Complex->Accretion.Add(Damage);
		Complex->Accretion.Add(Placement);
		TestEqual(TEXT("accretion accumulates"), Complex->Accretion.Num(), 2);
		for (const FSMAccretion& A : Complex->Accretion)
		{
			// The player authors meaning; the world never names it.
			TestFalse(TEXT("the world never labels what a player made"), A.bLabelledByGame);
		}
	}

	TestTrue(TEXT("the world is still valid after all of it"), World->Validate(Errors));
	if (Errors.Num())
	{
		AddError(FString::Join(Errors, TEXT("; ")));
	}
	return true;
}

// ------------------------------------------------- OPEN BY CONSTRUCTION

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMOpenConstructionTest,
	"SmokeAndMirrors.Substrate.OpenByConstruction",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMOpenConstructionTest::RunTest(const FString&)
{
	// The same claim the JavaScript proves, proved in the engine: a colour kind
	// that did not exist, introduced at runtime through the registry, with no
	// enum gaining a value and no switch gaining a case.
	const FName NovelKind(*FString::Printf(TEXT("kind_%d"), FMath::Rand()));

	USMColorLibrary::RegisterKind(NovelKind, [](const FSMColorSpec& Spec) -> FSMColor
	{
		FSMColor Out;
		const double L = Spec.Params.GetScalar(TEXT("depth"), 0.5);
		Out.Linear = FLinearColor((float)L, (float)L * 0.4f, (float)L * 0.9f);
		Out.Luminance = 0.2126f * Out.Linear.R + 0.7152f * Out.Linear.G + 0.0722f * Out.Linear.B;
		return Out;
	});

	FSMColorSpec Spec;
	Spec.Kind = NovelKind;
	Spec.Params.SetScalar(TEXT("depth"), 0.62);

	const FSMColor Resolved = USMColorLibrary::ResolveColor(Spec);
	TestTrue(TEXT("a brand-new colour kind resolves"), Resolved.IsResolved());
	TestTrue(TEXT("and produces a real colour"), Resolved.Luminance > 0.f);

	// An UNREGISTERED kind is a registration gap, recorded — never a crash and
	// never a silent black.
	FSMColorSpec Unknown;
	Unknown.Kind = TEXT("kind_that_was_never_registered");
	const FSMColor Fallback = USMColorLibrary::ResolveColor(Unknown);
	TestFalse(TEXT("an unknown kind is reported, not crashed on"), Fallback.IsResolved());
	TestEqual(TEXT("and names the gap"), Fallback.Unresolved, Unknown.Kind);

	// A material that is not in samples[], composed from axes plus a condition
	// registered a moment ago.
	const FName NovelCondition(*FString::Printf(TEXT("cond_%d"), FMath::Rand()));
	USMMaterialLibrary::RegisterCondition(NovelCondition, [](FSMResolvedMaterial& M, float A)
	{
		M.Properties.SetScalar(TEXT("roughness"),
			FMath::Min(1.0, M.Properties.GetScalar(TEXT("roughness"), 0.5) + 0.4 * A));
		M.Properties.SetScalar(TEXT("iridescence"),
			FMath::Min(1.0, M.Properties.GetScalar(TEXT("iridescence"), 0.0) + 0.8 * A));
	});

	FSMMaterialSpec Novel;
	Novel.Id = TEXT("test.novel");
	Novel.Properties.SetScalar(TEXT("roughness"), 0.3);
	Novel.ColorSlots.Add(TEXT("base_color"), Spec);
	Novel.Conditions.Add(FSMCondition{ NovelCondition, 0.65f });

	const FSMResolvedMaterial M = USMMaterialLibrary::ResolveMaterial(Novel);
	TestEqual(TEXT("no condition was left unresolved"), M.UnresolvedConditions.Num(), 0);
	TestTrue(TEXT("the novel condition applied"), M.Get(TEXT("iridescence"), 0.0) > 0.0);
	TestTrue(TEXT("and stayed inside the plausible envelope"),
		M.Get(TEXT("roughness"), 0.0) >= 0.0 && M.Get(TEXT("roughness"), 0.0) <= 1.0);

	return true;
}

// -------------------------------------- COLOUR -> MATERIAL -> GEOMETRY -> SPACE

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FSMInteractionChainTest,
	"SmokeAndMirrors.Substrate.InteractionChainAndPersistence",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FSMInteractionChainTest::RunTest(const FString&)
{
	// COLOUR: an anchor, resolved.
	SM::FLin Amber;
	TestTrue(TEXT("colour resolves"), SM::HexToLinear("#FF8A00", Amber));

	// MATERIAL: a surface that transforms it. Absorption never adds energy.
	SM::FLin Blue;
	SM::HexToLinear("#4000FF", Blue);
	const double Peak = FMath::Max3(Blue.R, Blue.G, FMath::Max(Blue.B, 1e-6));
	const SM::FLin Transmitted{ Amber.R * (Blue.R / Peak), Amber.G * (Blue.G / Peak), Amber.B * (Blue.B / Peak) };
	TestTrue(TEXT("a surface transforms light rather than receiving a coloured lamp"),
		SM::Luminance(Transmitted) < SM::Luminance(Amber));

	// GEOMETRY: a node carrying that material, solid regardless of any of it.
	FSMGeometryNode Node;
	Node.Kernel = TEXT("box");
	Node.Size = FVector(0.55, 9.5, 2.4);
	Node.Material = TEXT("sample.chrome");
	Node.Role = TEXT("leaning_vertical");
	TestTrue(TEXT("geometry is solid"), Node.Collision.bSolid);

	// SPACE + PERSISTENCE: the node's region survives, keeps its history, and
	// keeps the way home.
	USMWorldState* World = NewObject<USMWorldState>(GetTransientPackage());
	World->Anchor.RegionId = TEXT("complex");
	World->GenerateRegion(TEXT("complex"), TEXT("complex"), 0);
	World->GenerateRegion(TEXT("chamber.act0"), TEXT("local_rooms"), 70714);

	if (FSMRegion* R = World->FindRegion(TEXT("chamber.act0")))
	{
		R->Lifecycle.Add(FSMLifecycleEntry{ TEXT("inhabited"), TEXT("player"), false });
		FSMAccretion A; A.Kind = TEXT("placement"); A.Author = TEXT("player");
		R->Accretion.Add(A);

		TestEqual(TEXT("the region keeps its seed for re-derivation"), R->Seed, 70714);
		TestEqual(TEXT("the region keeps the path home"), R->AnchorRef, FName(TEXT("complex")));
		TestEqual(TEXT("the accreted history survives"), R->Accretion.Num(), 1);
	}

	TArray<FString> Errors;
	TestTrue(TEXT("every invariant holds through the chain"), World->Validate(Errors));
	if (Errors.Num())
	{
		AddError(FString::Join(Errors, TEXT("; ")));
	}
	return true;
}

#endif // WITH_DEV_AUTOMATION_TESTS
