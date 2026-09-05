// Copyright Smoke & Mirrors.

#include "SMColor.h"
#include "SMColorMath.h"

namespace SMColorInternal
{
	static TSMRegistry<FSMColorResolver>& Kinds()
	{
		static TSMRegistry<FSMColorResolver> Registry;
		return Registry;
	}

	static TMap<FName, FSMColorSpec>& Tokens()
	{
		static TMap<FName, FSMColorSpec> Table;
		return Table;
	}

	static FSMColor Canonical(const FLinearColor& Lin)
	{
		FSMColor Out;
		Out.Linear = FLinearColor(FMath::Max(0.f, Lin.R), FMath::Max(0.f, Lin.G), FMath::Max(0.f, Lin.B), Lin.A);
		Out.Luminance = 0.2126f * Out.Linear.R + 0.7152f * Out.Linear.G + 0.0722f * Out.Linear.B;
		return Out;
	}
}

void USMColorLibrary::RegisterKind(FName Kind, FSMColorResolver Resolver)
{
	SMColorInternal::Kinds().Register(Kind, MoveTemp(Resolver));
}

void USMColorLibrary::DefineToken(FName Token, const FSMColorSpec& Spec)
{
	SMColorInternal::Tokens().Add(Token, Spec);
}

FSMColor USMColorLibrary::ResolveToken(FName Token)
{
	if (const FSMColorSpec* Spec = SMColorInternal::Tokens().Find(Token))
	{
		return ResolveColor(*Spec);
	}

	// An unknown token is a data gap. Defined fallback plus a warning; never a
	// crash and never a silent black (constitution/07).
	UE_LOG(LogTemp, Warning, TEXT("[S&M] Unknown colour token '%s'."), *Token.ToString());
	FSMColor Out = SMColorInternal::Canonical(FLinearColor::Gray);
	Out.Unresolved = Token;
	return Out;
}

FSMColor USMColorLibrary::ResolveColor(const FSMColorSpec& Spec)
{
	if (const FSMColorResolver* Resolver = SMColorInternal::Kinds().Find(Spec.Kind))
	{
		return (*Resolver)(Spec);
	}

	// An unregistered KIND is a registration gap, not a validation failure.
	// The caller can see exactly which kind was missing and register it.
	UE_LOG(LogTemp, Warning, TEXT("[S&M] No resolver registered for colour kind '%s'."), *Spec.Kind.ToString());
	FSMColor Out = SMColorInternal::Canonical(FLinearColor::Gray);
	Out.Unresolved = Spec.Kind;
	return Out;
}

FLinearColor USMColorLibrary::SetLightColorFromHex(const FString& HexCode, float Intensity)
{
	FString Hex = HexCode;
	Hex.RemoveFromStart(TEXT("#"));

	// Parsed by SMColorMath.h, so the anchors go through the same code path the
	// parity harness verifies against the JavaScript reference. The sRGB ->
	// linear conversion is EXPLICIT: relying on an implicit one is how an
	// anchor silently stops being the value the owner specified (Law 14).
	SM::FLin Parsed;
	if (!SM::HexToLinear(TCHAR_TO_UTF8(*Hex), Parsed))
	{
		UE_LOG(LogTemp, Warning, TEXT("[S&M] Invalid hex '%s'. Using the defined fallback."), *HexCode);
		return FLinearColor::Gray * Intensity;
	}

	const FLinearColor Lin((float)Parsed.R, (float)Parsed.G, (float)Parsed.B, 1.f);

	// Intensity, energy, saturation, beam width and attenuation are SEPARATE
	// parameters. This function returns colour only.
	return Lin * Intensity;
}

FVector USMColorLibrary::LinearToOklab(const FLinearColor& In)
{
	// Delegates to SMColorMath.h, which is compiled and numerically compared
	// against src/substrate/color.js by tools/cpp-parity on every CI run.
	//
	// This function previously used FMath::Pow(x, 1.0f/3.0f). The LMS terms are
	// negative for saturated colours, and pow() with a fractional exponent and a
	// negative base is NaN — so the perceptual space would have silently
	// collapsed on exactly the colours this game is built out of.
	const SM::FLab Lab = SM::LinearToOklab(SM::FLin{ In.R, In.G, In.B });
	return FVector(Lab.L, Lab.A, Lab.B);
}

FLinearColor USMColorLibrary::OklabToLinear(const FVector& Lab)
{
	const SM::FLin C = SM::OklabToLinear(SM::FLab{ Lab.X, Lab.Y, Lab.Z });
	return FLinearColor((float)C.R, (float)C.G, (float)C.B);
}

FLinearColor USMColorLibrary::TemperatureToLinear(float Kelvin)
{
	const SM::FLin C = SM::TemperatureToLinear(Kelvin);
	return FLinearColor((float)C.R, (float)C.G, (float)C.B);
}
