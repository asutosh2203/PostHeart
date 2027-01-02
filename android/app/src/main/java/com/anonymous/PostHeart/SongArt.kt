package com.anonymous.PostHeart

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

// Album art for the widget. RemoteViews can't load URLs, so the cover is downloaded to filesDir,
// downscaled, and the widget reads it from there.
object SongArt {
    private const val FILE = "song_art_sq.png"
    private const val OLD_FILE = "song_art.png" // pre-rounded copy from the first version
    private const val SIZE = 160 // px: keeps the RemoteViews bitmap small
    private const val MAX_BYTES = 2_000_000

    private fun file(context: Context) = File(context.filesDir, FILE)

    // Spotify's guidelines ask for 4 dp corners on the cover. RemoteViews can't clip, so round at the size it is shown.
    fun load(context: Context, displayDp: Float): Bitmap? =
        file(context).takeIf { it.exists() }?.let { BitmapFactory.decodeFile(it.path) }?.let { rounded(it, 4f / displayDp) }

    // Blocking network call: run it off the main thread. Keeps the file in step with the payload:
    // no songArt -> file deleted; a failed download -> file deleted (the widget shows the title without art).
    @Synchronized
    fun sync(context: Context, payload: String) {
        val url = try { JSONObject(payload).optString("songArt", "") } catch (e: Exception) { "" }
        val prefs = context.getSharedPreferences("DATA", Context.MODE_PRIVATE)
        val f = file(context)
        File(context.filesDir, OLD_FILE).delete()
        if (url.isEmpty()) {
            f.delete()
            prefs.edit().remove("songArtUrl").apply()
            return
        }
        if (url == prefs.getString("songArtUrl", null) && f.exists()) return
        val bitmap = try { download(url) } catch (e: Exception) { null }
        if (bitmap == null) {
            f.delete()
            prefs.edit().remove("songArtUrl").apply()
            return
        }
        f.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
        prefs.edit().putString("songArtUrl", url).apply()
    }

    private fun download(url: String): Bitmap? {
        if (!url.startsWith("https://")) return null
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 5000
        conn.readTimeout = 8000
        try {
            if (conn.responseCode != 200 || conn.contentLength > MAX_BYTES) return null
            val bytes = conn.inputStream.use { it.readBytes() }
            if (bytes.size > MAX_BYTES) return null
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
            if (bounds.outWidth <= 0) return null
            var sample = 1
            while (bounds.outWidth / (sample * 2) >= SIZE) sample *= 2
            val raw = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
                ?: return null
            return Bitmap.createScaledBitmap(raw, SIZE, SIZE, true)
        } finally {
            conn.disconnect()
        }
    }

    private fun rounded(src: Bitmap, fraction: Float): Bitmap {
        val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = BitmapShader(src, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
        val radius = src.width * fraction
        Canvas(out).drawRoundRect(RectF(0f, 0f, src.width.toFloat(), src.height.toFloat()), radius, radius, paint)
        return out
    }
}
