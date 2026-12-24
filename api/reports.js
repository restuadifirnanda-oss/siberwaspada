
module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method tidak diizinkan"
    });
  }

  try {
    const { report_type, reported_value, description } = req.body || {};

    if (!report_type || !reported_value || !description) {
      return res.status(400).json({
        success: false,
        message: "Semua kolom laporan wajib diisi"
      });
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if (!url || !key) {
      return res.status(500).json({
        success: false,
        message: "Konfigurasi database belum lengkap"
      });
    }

    const response = await fetch(
      `${url}/rest/v1/reports`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": key,
          "Authorization": `Bearer ${key}`,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({
          report_type,
          reported_value,
          description,
          status: "pending"
        })
      }
    );

    if (!response.ok) {
      return res.status(500).json({
        success: false,
        message: "Gagal menyimpan laporan"
      });
    }

    return res.status(201).json({
      success: true,
      message: "Laporan berhasil dikirim"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server"
    });
  }
};
 
