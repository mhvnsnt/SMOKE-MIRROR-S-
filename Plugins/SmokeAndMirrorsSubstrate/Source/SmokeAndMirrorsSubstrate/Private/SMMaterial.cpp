// Copyright Smoke & Mirrors.

#include "SMMaterial.h"

namespace SMMaterialInternal
{
	static TSMRegistry<FSMConditionFn>& Conditions()
	{
		static TSMRegistry<FSMConditionFn> Registry;
		return Registry;
	}

	static TMap<FName, FSMMaterialSpec>& Library()
	{
		static TMap<FName, FSMMaterialSpec> Table;
		return Table;
	}

	// Known axes carry a range so a condition can never push a surface outside
	// the physically plausible envelope by accident. Unknown axes pass through
	// untouched — that is what keeps the space open.
	static const TMap<FName, FVector2D>& Axes()
	{
		static const TMap<FName, FVector2D> Ranges = {
			{ TEXT("metalness"), { 0, 1 } }, { TEXT("roughness"), { 0, 1 } },
			{ TEXT("specular"), { 0, 1 } },  { TEXT("specular_tint"), { 0, 1 } },
			{ TEXT("ior"), { 1, 3 } },       { TEXT("anisotropy"), { -1, 1 } },
			{ TEXT("normal_intensity"), { 0, 4 } },
			{ TEXT("clearcoat"), { 0, 1 } }, { TEXT("clearcoat_roughness"), { 0, 1 } },
			{ TEXT("sheen"), { 0, 1 } },     { TEXT("iridescence"), { 0, 1 } },
			{ TEXT("iridescence_thickness_nm"), { 0, 1200 } },
			{ TEXT("opacity"), { 0, 1 } },   { TEXT("transmission"), { 0, 1 } },
			{ TEXT("scattering"), { 0, 1 } },{ TEXT("scattering_phase_g"), { -1, 1 } },
			{ TEXT("subsurface"), { 0, 1 } },{ TEXT("hardness"), { 0, 1 } },
			{ TEXT("structural_strength"), { 0, 1 } }, { TEXT("fragility"), { 0, 1 } },
			{ TEXT("friction"), { 0, 2 } },  { TEXT("restitution"), { 0, 1 } },
			{ TEXT("reflectivity"), { 0, 1 } },
			{ TEXT("optical_transmission"), { 0, 1 } },
			{ TEXT("optical_absorption"), { 0, 1 } },
			{ TEXT("energy_retention"), { 0, 1 } },
			{ TEXT("energy_release_rate"), { 0, 1 } },
			{ TEXT("integrity"), { 0, 1 } },
		};
		return Ranges;
	}

	static void ApplyDefaults(FSMResolvedMaterial& M)
	{
		static const TMap<FName, double> Defaults = {
			{ TEXT("metalness"), 0.0 }, { TEXT("roughness"), 0.5 }, { TEXT("specular"), 0.5 },
			{ TEXT("ior"), 1.5 }, { TEXT("opacity"), 1.0 }, { TEXT("transmission"), 0.0 },
			{ TEXT("scattering"), 0.0 }, { TEXT("subsurface"), 0.0 },
			{ TEXT("emissive_intensity"), 0.0 }, { TEXT("clearcoat"), 0.0 },
			{ TEXT("sheen"), 0.0 }, { TEXT("iridescence"), 0.0 }, { TEXT("anisotropy"), 0.0 },
			{ TEXT("normal_intensity"), 1.0 }, { TEXT("density"), 2400.0 },
			{ TEXT("hardness"), 0.5 }, { TEXT("structural_strength"), 0.5 },
			{ TEXT("fragility"), 0.2 }, { TEXT("friction"), 0.6 }, { TEXT("restitution"), 0.1 },
			{ TEXT("temperature_k"), 293.0 }, { TEXT("integrity"), 1.0 },
			{ TEXT("reflectivity"), 0.04 }, { TEXT("optical_transmission"), 0.0 },
			{ TEXT("optical_absorption"), 0.96 }, { TEXT("energy_retention"), 0.0 },
			{ TEXT("energy_release_rate"), 0.0 },
		};
		for (const TPair<FName, double>& D : Defaults)
		{
			if (!M.Properties.Scalars.Contains(D.Key)) { M.Properties.SetScalar(D.Key, D.Value); }
		}
	}
}

void USMMaterialLibrary::RegisterCondition(FName Id, FSMConditionFn Fn)
{
	SMMaterialInternal::Conditions().Register(Id, MoveTemp(Fn));
}

void USMMaterialLibrary::DefineMaterial(FName Id, const FSMMaterialSpec& Spec)
{
	FSMMaterialSpec Copy = Spec;
	Copy.Id = Id;
	SMMaterialInternal::Library().Add(Id, Copy);
}

FSMResolvedMaterial USMMaterialLibrary::ResolveMaterial(const FSMMaterialSpec& Spec)
{
	FSMResolvedMaterial Out;

	// Compose from a base first, so a "material" is genuinely a composition and
	// not a copy someone edited.
	if (!Spec.Base.IsNone())
	{
		if (const FSMMaterialSpec* BaseSpec = SMMaterialInternal::Library().Find(Spec.Base))
		{
			Out = ResolveMaterial(*BaseSpec);
		}
	}

	for (const TPair<FName, double>& P : Spec.Properties.Scalars) { Out.Properties.SetScalar(P.Key, P.Value); }
	for (const TPair<FName, FString>& P : Spec.Properties.Strings) { Out.Properties.Strings.Add(P.Key, P.Value); }
	for (const TPair<FName, FSMColorSpec>& P : Spec.ColorSlots)
	{
		Out.Colors.Add(P.Key, USMColorLibrary::ResolveColor(P.Value));
	}

	SMMaterialInternal::ApplyDefaults(Out);

	// Conditions compose in any order and any combination. That is why the
	// reachable material set is unbounded from a handful of bases, and why
	// adding one never requires touching a material.
	for (const FSMCondition& C : Spec.Conditions)
	{
		if (const FSMConditionFn* Fn = SMMaterialInternal::Conditions().Find(C.Id))
		{
			(*Fn)(Out, FMath::Clamp(C.Amount, 0.f, 1.f));
		}
		else
		{
			// A registration gap, recorded rather than silently skipped.
			Out.UnresolvedConditions.Add(C.Id);
		}
	}

	// Clamp every KNOWN axis afterwards. Nothing may leave the physically
	// plausible envelope by accident; unknown axes are left alone.
	for (TPair<FName, double>& P : Out.Properties.Scalars)
	{
		if (const FVector2D* Range = SMMaterialInternal::Axes().Find(P.Key))
		{
			P.Value = FMath::Clamp(P.Value, Range->X, Range->Y);
		}
	}

	return Out;
}
