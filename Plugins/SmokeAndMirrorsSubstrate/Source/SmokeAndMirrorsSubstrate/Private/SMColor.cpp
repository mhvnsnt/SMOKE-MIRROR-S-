// Copyright Smoke & Mirrors.

#include "SMColor.h"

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

	static float SrgbToLinear(float C)
	{
		return C <= 0.04045f ? C / 12.92f : FMath::Pow((C + 0.055f) / 1.055f, 2.4f);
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

	bool bValid = (Hex.Len() == 6 || Hex.Len() == 8);
	for (int32 i = 0; bValid && i < Hex.Len(); ++i)
	{
		bValid = FChar::IsHexDigit(Hex[i]);
	}

	if (!bValid)
	{
		UE_LOG(LogTemp, Warning, TEXT("[S&M] Invalid hex '%s'. Using the defined fallback."), *HexCode);
		return FLinearColor::Gray * Intensity;
	}

	// FColor::FromHex handles both lengths and is case-insensitive. The sRGB ->
	// linear conversion is EXPLICIT: relying on an implicit one is how an
	// anchor silently stops being the value the owner specified (Law 14).
	const FColor Srgb = FColor::FromHex(Hex);
	const FLinearColor Lin(
		SMColorInternal::SrgbToLinear(Srgb.R / 255.f),
		SMColorInternal::SrgbToLinear(Srgb.G / 255.f),
		SMColorInternal::SrgbToLinear(Srgb.B / 255.f),
		Srgb.A / 255.f);

	// Intensity, energy, saturation, beam width and attenuation are SEPARATE
	// parameters. This function returns colour only.
	return Lin * Intensity;
}

FVector USMColorLibrary::LinearToOklab(const FLinearColor& In)
{
	const float l = FMath::Pow(0.4122214708f * In.R + 0.5363325363f * In.G + 0.0514459929f * In.B, 1.f / 3.f);
	const float m = FMath::Pow(0.2119034982f * In.R + 0.6806995451f * In.G + 0.1073969566f * In.B, 1.f / 3.f);
	const float s = FMath::Pow(0.0883024619f * In.R + 0.2817188376f * In.G + 0.6299787005f * In.B, 1.f / 3.f);

	return FVector(
		0.2104542553f * l + 0.7936177850f * m - 0.0040720468f * s,
		1.9779984951f * l - 2.4285922050f * m + 0.4505937099f * s,
		0.0259040371f * l + 0.7827717662f * m - 0.8086757660f * s);
}

FLinearColor USMColorLibrary::OklabToLinear(const FVector& Lab)
{
	const float l = FMath::Cube(Lab.X + 0.3963377774f * Lab.Y + 0.2158037573f * Lab.Z);
	const float m = FMath::Cube(Lab.X - 0.1055613458f * Lab.Y - 0.0638541728f * Lab.Z);
	const float s = FMath::Cube(Lab.X - 0.0894841775f * Lab.Y - 1.2914855480f * Lab.Z);

	return FLinearColor(
		 4.0767416621f * l - 3.3077115913f * m + 0.2309699292f * s,
		-1.2684380046f * l + 2.6097574011f * m - 0.3413193965f * s,
		-0.0041960863f * l - 0.7034186147f * m + 1.7076147010f * s);
}

FLinearColor USMColorLibrary::TemperatureToLinear(float Kelvin)
{
	// Planckian locus approximation. A heated material EMITS; nobody assigns it
	// a colour, and this is the function that makes that true.
	const float T = FMath::Clamp(Kelvin, 1000.f, 20000.f);
	const float t = 1000.f / T;

	float x;
	if (T < 4000.f)
	{
		x = -0.2661239f * t * t * t - 0.2343589f * t * t + 0.8776956f * t + 0.179910f;
	}
	else
	{
		x = -3.0258469f * t * t * t + 2.1070379f * t * t + 0.2226347f * t + 0.240390f;
	}

	float y;
	if (T < 2222.f)
	{
		y = -1.1063814f * x * x * x - 1.34811020f * x * x + 2.18555832f * x - 0.20219683f;
	}
	else if (T < 4000.f)
	{
		y = -0.9549476f * x * x * x - 1.37418593f * x * x + 2.09137015f * x - 0.16748867f;
	}
	else
	{
		y = 3.0817580f * x * x * x - 5.87338670f * x * x + 3.75112997f * x - 0.37001483f;
	}

	const float Y = 1.f;
	const float X = (x / y) * Y;
	const float Z = ((1.f - x - y) / y) * Y;

	FLinearColor Lin(
		 3.2404542f * X - 1.5371385f * Y - 0.4985314f * Z,
		-0.9692660f * X + 1.8760108f * Y + 0.0415560f * Z,
		 0.0556434f * X - 0.2040259f * Y + 1.0572252f * Z);

	const float Peak = FMath::Max3(Lin.R, FMath::Max(Lin.G, Lin.B), KINDA_SMALL_NUMBER);
	return FLinearColor(FMath::Max(0.f, Lin.R) / Peak, FMath::Max(0.f, Lin.G) / Peak, FMath::Max(0.f, Lin.B) / Peak);
}
