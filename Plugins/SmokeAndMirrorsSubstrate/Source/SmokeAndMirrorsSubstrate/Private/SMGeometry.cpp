// Copyright Smoke & Mirrors.

#include "SMGeometry.h"

namespace SMGeometryInternal
{
	static TSMRegistry<FSMFormFn>& Forms()
	{
		static TSMRegistry<FSMFormFn> Registry;
		return Registry;
	}

	static FVector Dims(const FSMGeometryNode& N)
	{
		return N.Size * N.Transform.GetScale3D();
	}
}

void USMGeometryLibrary::RegisterForm(FName Form, FSMFormFn Fn)
{
	SMGeometryInternal::Forms().Register(Form, MoveTemp(Fn));
}

void USMGeometryLibrary::Compile(const FSMGeometrySpec& Spec, int32 Seed, TArray<FSMGeometryNode>& Out)
{
	FRandomStream Rng(Seed);

	if (const FSMFormFn* Fn = SMGeometryInternal::Forms().Find(Spec.Form))
	{
		(*Fn)(Spec.Params, Rng, Out);
	}
	else
	{
		// An unregistered form is a registration gap, recorded on the node
		// rather than guessed at or crashed on.
		FSMGeometryNode Node;
		Node.Kernel = TEXT("box");
		Node.Role = TEXT("unresolved_form");
		Out.Add(Node);
	}

	for (FSMGeometryNode& N : Out)
	{
		N.Transform = N.Transform * Spec.Transform;
		if (N.Material.IsNone()) { N.Material = Spec.Material; }
	}
}

float USMGeometryLibrary::NegativeSpace(const TArray<FSMGeometryNode>& Nodes)
{
	// LAW 11. Negative space is budgeted content, so it is MEASURED.
	FBox Bounds(ForceInit);
	double Occupied = 0.0;

	for (const FSMGeometryNode& N : Nodes)
	{
		if (!N.Collision.bSolid || N.Kernel == TEXT("void")) { continue; }

		const FVector D = SMGeometryInternal::Dims(N);
		if (D.X <= 0 || D.Y <= 0 || D.Z <= 0) { continue; }

		Occupied += D.X * D.Y * D.Z;

		// Exact world AABB of a rotated box: each axis extent is the sum of
		// |R_ij| * half_j. A diagonal-radius approximation inflates a thin slab
		// by an order of magnitude, which would make this measurement lie.
		const FMatrix M = N.Transform.ToMatrixNoScale();
		const FVector P = N.Transform.GetLocation();
		FVector Extent;
		for (int32 i = 0; i < 3; ++i)
		{
			Extent[i] = FMath::Abs(M.M[i][0]) * D.X * 0.5
			          + FMath::Abs(M.M[i][1]) * D.Y * 0.5
			          + FMath::Abs(M.M[i][2]) * D.Z * 0.5;
		}
		Bounds += FBox(P - Extent, P + Extent);
	}

	const FVector Size = Bounds.GetSize();
	const double Volume = Size.X * Size.Y * Size.Z;
	return Volume > 0.0 ? (float)(1.0 - FMath::Min(1.0, Occupied / Volume)) : 0.f;
}

FSMPlaneOpposition USMGeometryLibrary::MeasurePlaneOpposition(const TArray<FSMGeometryNode>& Nodes, FVector BeamDirection)
{
	// VR-002. Measuring only max and min alignment across the node SET is not
	// enough: a grid of axis-aligned frames trivially satisfies it, because any
	// box has faces on three orthogonal axes. What separates lit metal from
	// flat panels is OBLIQUE AREA — surfaces at intermediate angles, where the
	// falloff across the face is the gradient the eye reads as lit.
	FSMPlaneOpposition Result;
	const FVector Dir = BeamDirection.GetSafeNormal();

	double Total = 0, Lit = 0, Dark = 0, Oblique = 0;

	for (const FSMGeometryNode& N : Nodes)
	{
		if (!N.Collision.bSolid || N.Kernel == TEXT("void")) { continue; }

		const FVector D = SMGeometryInternal::Dims(N);
		if (D.X <= 0 || D.Y <= 0 || D.Z <= 0) { continue; }

		const FMatrix M = N.Transform.ToMatrixNoScale();
		const double Areas[3] = { D.Y * D.Z, D.X * D.Z, D.X * D.Y };

		for (int32 Axis = 0; Axis < 3; ++Axis)
		{
			const FVector Normal = M.GetUnitAxis((EAxis::Type)(EAxis::X + Axis));
			const double A = FMath::Abs(FVector::DotProduct(Normal, Dir));
			const double Area = Areas[Axis] * 2.0;

			Total += Area;
			if (A >= 0.8)      { Lit += Area; }
			else if (A <= 0.2) { Dark += Area; }
			else               { Oblique += Area; }

			Result.MaxAlign = FMath::Max(Result.MaxAlign, (float)A);
			Result.MinAlign = FMath::Min(Result.MinAlign, (float)A);
		}
		++Result.Measured;
	}

	if (Total > 0.0)
	{
		Result.Lit = (float)(Lit / Total);
		Result.Dark = (float)(Dark / Total);
		Result.Oblique = (float)(Oblique / Total);
	}
	Result.Spread = Result.MaxAlign - Result.MinAlign;
	return Result;
}
