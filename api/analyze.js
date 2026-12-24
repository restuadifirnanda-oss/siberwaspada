
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Metode tidak diizinkan."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "Konfigurasi AI belum tersedia."
    });
  }

  const { reportType, reportValue, description } = req.body || {};

  if (
    typeof reportType !== "string" ||
    typeof reportValue !== "string" ||
    typeof description !== "string" ||
    !reportType.trim() ||
    !reportValue.trim() ||
    !description.trim() ||
    reportValue.length > 300 ||
    description.length > 2000
  ) {
    return res.status(400).json({
      error: "Data laporan tidak valid atau terlalu panjang."
    });
  }

  const prompt = `
Kamu adalah AI analis keamanan digital SiberWaspada.

Analisis laporan berikut untuk menemukan indikasi penipuan online.

Jenis laporan: ${reportType}
Data yang dilaporkan: ${reportValue}
Kronologi: ${description}

Berikan hasil dalam bahasa Indonesia dengan format:

1. Ringkasan analisis
2. Indikasi mencurigakan
3. Tingkat risiko: Rendah, Sedang, atau Tinggi
4. Alasan penilaian
5. Saran tindakan aman

Jangan menyatakan seseorang pasti penipu tanpa bukti.
Jangan mengarang informasi atau mengklaim telah melacak lokasi.
Jika bukti tidak cukup, katakan demikian.
`;

  try {
    
let response;
let data;


for (let attempt = 1; attempt <= 3; attempt++) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            maxOutputTokens: 700,
            temperature: 0.3
          }
        }),
        signal: controller.signal
      }
    );

    data = await response.json();

  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({
        error: "Gemini terlalu lama merespons. Silakan coba lagi."
      });
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }

  if (response.ok || response.status !== 503 || attempt === 3) {
    break;
  }

  await new Promise(resolve => setTimeout(resolve, attempt * 2000));
}

if (!response.ok) {
  console.error("Gemini error:", response.status, data.error);

  return res.status(502).json({
    error: "Gemini error " + response.status + ": " +
      (data.error?.message || "Penyebab belum diketahui.")
  });
}


    const analysis =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("\n");

    if (!analysis) {
      return res.status(502).json({
        error: "AI belum memberikan hasil analisis."
      });
    }

    return res.status(200).json({
      success: true,
      analysis
    });

  } catch (error) {
    return res.status(500).json({
      error: "Terjadi kesalahan saat menghubungi AI."
    });
  }
}
