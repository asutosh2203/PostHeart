package com.anonymous.PostHeart

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.TypefaceSpan
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import androidx.core.content.res.ResourcesCompat
import android.util.TypedValue
import android.view.View
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale


class HelloWidget : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        // Loop through every instance of the widget
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    // Redraw on resize: the note image is sized to the widget width.
    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        updateAppWidget(context, appWidgetManager, appWidgetId, newOptions)
    }
}

internal fun updateAppWidget(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    options: Bundle = appWidgetManager.getAppWidgetOptions(appWidgetId)
) {
    val widthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 355)
    val heightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)
    // A post with a song needs room for the strip: default height drops the theme art, taller widgets keep it.
    val tall = heightDp >= TALL_DP
    val regularLayout = when {
        !currentPost(context).hasSong -> R.layout.widget_layout
        tall -> R.layout.widget_layout_song_tall
        else -> R.layout.widget_layout_song
    }
    val regular = buildViews(context, regularLayout, false, widthDp - 36, tall)
    // Android 12+: the launcher picks the compact card for 2x2-ish sizes. Older versions use the regular card.
    val views = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        // A note with a song drops the theme art to make room; a song-only post keeps it.
        val post = currentPost(context)
        val compactLayout = if (post.hasSong && !post.songOnly) R.layout.widget_layout_compact_song else R.layout.widget_layout_compact
        val compact = buildViews(context, compactLayout, true, minOf(widthDp, 249) - 24, false)
        // The compact card stays square: in a taller cell, pad top and bottom so it floats in the middle.
        val padPx = (maxOf(0, (heightDp - minOf(widthDp, 249)) / 2) * context.resources.displayMetrics.density).toInt()
        compact.setViewPadding(R.id.widget_frame, 0, padPx, 0, padPx)
        RemoteViews(mapOf(SizeF(110f, 110f) to compact, SizeF(250f, 100f) to regular))
    } else regular
    appWidgetManager.updateAppWidget(appWidgetId, views)
}

private const val TALL_DP = 190

// What the widget needs to know about the current post before it picks a layout.
private class Post(val songName: String, val type: String, val text: String) {
    val hasSong get() = songName.isNotEmpty() && type != "sticker"
    val songOnly get() = hasSong && text.isBlank()
}

private fun currentPost(context: Context): Post = try {
    val json = JSONObject(context.getSharedPreferences("DATA", Context.MODE_PRIVATE).getString("appData", "{}"))
    Post(json.optString("songName", ""), json.optString("type", "text"), json.optString("text", ""))
} catch (e: Exception) { Post("", "text", "") }

private fun buildViews(context: Context, layoutRes: Int, compact: Boolean, noteWidthDp: Int, tall: Boolean): RemoteViews {
    // 1. Open the Locker
    val sharedPref = context.getSharedPreferences("DATA", Context.MODE_PRIVATE)
    val jsonString = sharedPref.getString("appData", "{}")

    // 2. Load the View
    val views = RemoteViews(context.packageName, layoutRes)

    try {
        // 3. Parse the JSON
        val json = JSONObject(jsonString)
        
        // Get the raw text (Renaming to 'rawText' to differentiate from final display)
        // Same day -> time, otherwise "DD MMM". Falls back to the pre-formatted string for old payloads.
        val ts = json.optLong("ts", 0L)
        val timeText = if (ts == 0L) json.optString("time", "") else {
            val a = Calendar.getInstance().apply { timeInMillis = ts }
            val b = Calendar.getInstance()
            val sameDay = a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)
            SimpleDateFormat(if (sameDay) "HH:mm" else "dd MMM", Locale.getDefault()).format(Date(ts))
        }
        val senderText = json.optString("sender", "")
        val noteType = json.optString("type", "text")
        val theme = json.optString("theme", "")

        // Colours come from the app's theme table via the payload; fall back to a neutral card.
        val panel = parseColor(json.optString("panel"), 0xFFFFF9E8.toInt())
        val text = parseColor(json.optString("textColor"), 0xFF2D3436.toInt())
        val meta = (text and 0x00FFFFFF) or 0xCC000000.toInt()

        // Art strip: theme_<id>_banner, hidden for themes without art.
        val bannerRes = context.resources.getIdentifier("theme_${theme}_banner", "drawable", context.packageName)
        if (bannerRes != 0) {
            views.setImageViewResource(R.id.widget_banner, bannerRes)
            views.setViewVisibility(R.id.widget_banner, View.VISIBLE)
        } else {
            views.setViewVisibility(R.id.widget_banner, View.GONE)
        }
        views.setInt(R.id.widget_panel, "setBackgroundColor", panel)

        val songName = if (noteType == "sticker") "" else json.optString("songName", "")
        val songArtists = json.optString("songArtists", "")
        val songUrl = json.optString("songUrl", "")
        val hasSong = songName.isNotEmpty()
        val songOnly = hasSong && json.optString("text", "").isBlank()
        val songArt = if (hasSong) SongArt.load(context, if (songOnly) 56f else 30f) else null
        // Spotify's guidelines: black icon on light backgrounds, white on dark.
        val luminance = (0.2126 * Color.red(panel) + 0.7152 * Color.green(panel) + 0.0722 * Color.blue(panel)) / 255
        val spotifyMark = if (luminance < 0.5) R.drawable.ic_spotify_white else R.drawable.ic_spotify_black

        if (noteType == "sticker") {
            val resId = context.resources.getIdentifier(json.optString("content", "sticker_heart"), "drawable", context.packageName)
            if (resId != 0) {
                views.setImageViewResource(R.id.widget_sticker, resId)
                views.setViewVisibility(R.id.widget_sticker, View.VISIBLE)
                views.setViewVisibility(R.id.widget_note, View.GONE)
                views.setViewVisibility(R.id.widget_note_image, View.GONE)
            }
        } else if (songOnly) {
            views.setViewVisibility(R.id.widget_sticker, View.GONE)
            views.setViewVisibility(R.id.widget_note, View.GONE)
            views.setViewVisibility(R.id.widget_note_image, View.GONE)
        } else {
            val rawText = json.optString("text", "Waiting for note...")
            views.setViewVisibility(R.id.widget_sticker, View.GONE)
            // Notes are capped at 70 chars in the app; older, longer ones get an ellipsis.
            // With a song the note gives up room: 2 lines on the compact card, 1 on a default-height regular card.
            val bitmap = when {
                compact -> if (hasSong) renderNote(context, rawText, text, 2, noteWidthDp, 15f, 12f, 44) else renderNote(context, rawText, text, 4, noteWidthDp, 15f, 12f, 60)
                hasSong -> renderNote(context, rawText, text, if (tall) 2 else 1, noteWidthDp, 19f, 14f, 0)
                else -> renderNote(context, rawText, text, 2, noteWidthDp, 19f, 14f, 0)
            }
            if (bitmap != null) {
                views.setImageViewBitmap(R.id.widget_note_image, bitmap)
                views.setContentDescription(R.id.widget_note_image, rawText)
                views.setViewVisibility(R.id.widget_note_image, View.VISIBLE)
                views.setViewVisibility(R.id.widget_note, View.GONE)
            } else {
                views.setTextViewText(R.id.widget_note, rawText)
                views.setViewVisibility(R.id.widget_note, View.VISIBLE)
                views.setViewVisibility(R.id.widget_note_image, View.GONE)
            }
        }

        // Song bits: strip under the note, big art for song-only posts, or just icon + name on the compact card.
        val songViews = if (compact) listOf(R.id.widget_song_row, R.id.widget_song_only) else listOf(R.id.widget_song_strip, R.id.widget_song_big)
        // The launcher re-applies changes onto the existing views when the layout is unchanged, so reset every
        // song view each time or the previous post's strip stays visible.
        listOf(R.id.widget_song_row, R.id.widget_song_only, R.id.widget_song_strip, R.id.widget_song_big).forEach {
            views.setViewVisibility(it, View.GONE)
        }
        if (hasSong) {
            if (compact) {
                val id = if (songOnly) R.id.widget_song_only else R.id.widget_song_row
                views.setViewVisibility(id, View.VISIBLE)
                views.setTextViewText(R.id.widget_song_only_name, nameWithArtist(songName, songArtists, text))
                views.setTextColor(R.id.widget_song_only_name, text)
                views.setTextViewText(R.id.widget_song_row_name, nameWithArtist(songName, songArtists, text))
                views.setTextColor(R.id.widget_song_row_name, meta)
                views.setImageViewResource(R.id.widget_song_only_icon, spotifyMark)
                views.setImageViewResource(R.id.widget_song_row_icon, spotifyMark)
            } else if (songOnly) {
                views.setViewVisibility(R.id.widget_song_big, View.VISIBLE)
                views.setTextViewText(R.id.widget_song_title_big, songName)
                views.setTextViewText(R.id.widget_song_artist_big, songArtists)
                views.setTextColor(R.id.widget_song_title_big, text)
                views.setTextColor(R.id.widget_song_artist_big, meta)
                views.setImageViewResource(R.id.widget_song_icon_big, spotifyMark)
                if (songArt != null) { views.setImageViewBitmap(R.id.widget_song_art_big, songArt); views.setViewVisibility(R.id.widget_song_art_big, View.VISIBLE) } else views.setViewVisibility(R.id.widget_song_art_big, View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_song_strip, View.VISIBLE)
                views.setTextViewText(R.id.widget_song_title_small, songName)
                views.setTextViewText(R.id.widget_song_artist_small, songArtists)
                views.setTextColor(R.id.widget_song_title_small, text)
                views.setTextColor(R.id.widget_song_artist_small, meta)
                views.setImageViewResource(R.id.widget_song_icon_small, spotifyMark)
                if (songArt != null) { views.setImageViewBitmap(R.id.widget_song_art_small, songArt); views.setViewVisibility(R.id.widget_song_art_small, View.VISIBLE) } else views.setViewVisibility(R.id.widget_song_art_small, View.GONE)
            }
            // The song area opens the track; the rest of the widget still opens PostHeart.
            val uri = Uri.parse(songUrl)
            if (uri.scheme == "https" && uri.host == "open.spotify.com") {
                val open = PendingIntent.getActivity(
                    context, 1,
                    Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                songViews.forEach { views.setOnClickPendingIntent(it, open) }
            }
        }

        views.setTextColor(R.id.widget_note, text)
        views.setTextColor(R.id.widget_signature, meta)
        views.setTextColor(R.id.widget_timestamp, meta)
        views.setTextViewText(R.id.widget_timestamp, timeText)
        views.setTextViewText(R.id.widget_signature, senderText.removePrefix("\u2014 ").let { if (it.isEmpty()) "" else "\u2014 $it" })

    } catch (e: Exception) {
        // Fallback: If parsing fails, show raw string with standard size
        views.setTextViewTextSize(R.id.widget_note, TypedValue.COMPLEX_UNIT_SP, 16f)
        views.setTextViewText(R.id.widget_note, jsonString)
        views.setTextViewText(R.id.widget_timestamp, "Error")
        views.setTextViewText(R.id.widget_signature, "")
    }

    // Tap anywhere on the widget -> open the app
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        views.setOnClickPendingIntent(
            R.id.widget_root,
            PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        )
    }

    return views
}

private fun parseColor(value: String, fallback: Int): Int =
    if (value.isEmpty()) fallback else try { Color.parseColor(value) } catch (e: IllegalArgumentException) { fallback }


// Draws the note in Kalam (RemoteViews can't set custom fonts). Returns null if the font fails to load.
// Picks the largest size from maxSp down to minSp that fits in maxLines (and maxHeightDp if > 0); below that it ellipsizes.
// "Song name • Artist": the artist follows in a lighter, regular-weight secondary style.
private fun nameWithArtist(name: String, artists: String, color: Int): CharSequence {
    if (artists.isBlank()) return name
    val out = SpannableStringBuilder(name)
    val from = out.length
    out.append(" \u2022 ").append(artists)
    val secondary = (color and 0x00FFFFFF) or 0x99000000.toInt()
    out.setSpan(ForegroundColorSpan(secondary), from, out.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    out.setSpan(TypefaceSpan("sans-serif"), from, out.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    return out
}

private fun renderNote(context: Context, text: String, color: Int, maxLines: Int, widthDp: Int, maxSp: Float, minSp: Float, maxHeightDp: Int): Bitmap? {
    val typeface = ResourcesCompat.getFont(context, R.font.kalam) ?: return null
    val metrics = context.resources.displayMetrics
    val widthPx = (widthDp * metrics.density).toInt()
    if (widthPx <= 0) return null
    val paint = TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
        this.typeface = typeface
        this.color = color
    }
    fun layoutAt(sizeSp: Float): StaticLayout {
        paint.textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sizeSp, metrics)
        return StaticLayout.Builder.obtain(text, 0, text.length, paint, widthPx)
            .setAlignment(Layout.Alignment.ALIGN_CENTER) // D-20: notes are centred in the widget
            .setMaxLines(maxLines)
            .setEllipsize(TextUtils.TruncateAt.END)
            .setLineSpacing(0f, 1.05f)
            .build()
    }
    val maxHeightPx = maxHeightDp * metrics.density
    var size = maxSp
    var layout = layoutAt(size)
    // lineCount is capped at maxLines, so a cut-off note shows up as an ellipsized last line.
    while (size > minSp && (layout.getEllipsisCount(layout.lineCount - 1) > 0 || (maxHeightDp > 0 && layout.height > maxHeightPx))) {
        size -= 1f
        layout = layoutAt(size)
    }
    val bitmap = Bitmap.createBitmap(widthPx, layout.height, Bitmap.Config.ARGB_8888)
    layout.draw(Canvas(bitmap))
    return bitmap
}
