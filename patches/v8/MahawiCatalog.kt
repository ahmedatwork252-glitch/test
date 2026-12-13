/* MahawiPlay catalog, GPL-3.0-or-later. */
package com.maxrave.simpmusic.ui.screen.home

import kotlinx.serialization.json.*
import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.client.plugins.HttpTimeout
import io.ktor.http.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.delay

internal data class CatalogItem(
    val id: String, val title: String, val artist: String = "",
    val artistId: String = "", val releaseId: String = "",
    val listens: Long = 0, val kind: String = "track",
    val videoId: String = "", val image: String = ""
) {
    val key get() = "$kind:$id"
}
internal object MahawiCatalog {
    private val client = HttpClient(CIO) {
        expectSuccess = true
        install(HttpTimeout) { requestTimeoutMillis = 16000; connectTimeoutMillis = 8000 }
    }
    private val mbLock = Mutex()
    private val portraits = mutableMapOf<String, Pair<String,String>>()
    private val parser = Json { ignoreUnknownKeys = true }
    private val uuid = Regex("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
    private fun JsonObject.str(k: String) = (get(k) as? JsonPrimitive)?.contentOrNull.orEmpty()
    private fun JsonObject.num(k: String) = (get(k) as? JsonPrimitive)?.longOrNull ?: 0
    private fun JsonObject.arr(k: String) = get(k) as? JsonArray ?: JsonArray(emptyList())
    private fun JsonObject.obj(k: String) = get(k) as? JsonObject ?: JsonObject(emptyMap())
    private fun valid(s: String) = uuid.matches(s)
    private fun JsonObject.artistId(): String = str("artist_mbid").takeIf(::valid)
        ?: arr("artist_mbids").mapNotNull { (it as? JsonPrimitive)?.contentOrNull }.firstOrNull(::valid).orEmpty()
    private suspend fun request(url: String): JsonElement {
        val body = client.get(url) {
            header(HttpHeaders.UserAgent, "MahawiPlay/8 (noncommercial catalog; https://github.com/ahmedatwork252-glitch/test)")
            accept(ContentType.Application.Json)
        }.bodyAsText()
        require(body.length <= 4_000_000) { "Catalog response too large" }
        return parser.parseToJsonElement(body)
    }
    private suspend fun mb(url: String): JsonElement = mbLock.withLock {
        try { request(url) } finally { delay(1100) }
    }
    fun parseChart(raw: JsonElement, kind: String): List<CatalogItem> {
        val root = raw as? JsonObject ?: error("Unexpected chart response")
        val field = if (kind == "artist") "artists" else "recordings"
        val items = (root["payload"] as? JsonObject)?.get(field) as? JsonArray ?: error("Missing chart $field")
        return items.mapNotNull { e ->
            val o = e as? JsonObject ?: return@mapNotNull null
            val name = o.str(if(kind=="artist") "artist_name" else "track_name").ifBlank { o.str("recording_name") }
            val aid = o.artistId()
            val id = if(kind=="artist") aid else o.str("recording_mbid")
            if(name.isBlank() || !valid(id)) return@mapNotNull null
            CatalogItem(id, name, o.str("artist_name"), aid, o.str("release_mbid"), o.num("listen_count"), kind)
        }.distinctBy { it.key }
    }
    suspend fun chart(kind: String): List<CatalogItem> {
        require(kind == "artist" || kind == "track")
        val entity = if(kind=="artist") "artists" else "recordings"
        return parseChart(request("https://api.listenbrainz.org/1/stats/sitewide/$entity?range=month&count=50"),kind)
    }
    suspend fun searchArtists(query: String): List<CatalogItem> {
        val raw = mb("https://musicbrainz.org/ws/2/artist/?query="+query.encodeURLParameter()+"&fmt=json&limit=30") as JsonObject
        return raw.arr("artists").mapNotNull {
            val o=it as? JsonObject ?: return@mapNotNull null
            val id=o.str("id"); val name=o.str("name")
            if(!valid(id)||name.isBlank()) null else CatalogItem(id,name,artistId=id,kind="artist")
        }.distinctBy { it.id }
    }
    suspend fun artistTracks(artist: CatalogItem): List<CatalogItem> {
        require(valid(artist.id))
        val raw=mb("https://musicbrainz.org/ws/2/recording?artist="+artist.id+"&inc=releases&fmt=json&limit=50") as JsonObject
        return raw.arr("recordings").mapNotNull {
            val o=it as? JsonObject ?: return@mapNotNull null
            val id=o.str("id"); val title=o.str("title"); val release=(o.arr("releases").firstOrNull() as? JsonObject)?.str("id").orEmpty()
            if(!valid(id)||title.isBlank()) null else CatalogItem(id,title,artist.title,artist.id,release)
        }.distinctBy { it.id }
    }
    suspend fun resolveVideo(item: CatalogItem): String? {
        require(valid(item.id))
        val raw=mb("https://musicbrainz.org/ws/2/recording/"+item.id+"?inc=url-rels&fmt=json") as JsonObject
        return raw.arr("relations").firstNotNullOfOrNull { e ->
            val rel=e as? JsonObject ?: return@firstNotNullOfOrNull null
            val url=rel.obj("url").str("resource")
            val u=runCatching { Url(url) }.getOrNull() ?: return@firstNotNullOfOrNull null
            if(u.protocol != URLProtocol.HTTPS) return@firstNotNullOfOrNull null
            val v=when(u.host) {
                "youtube.com","www.youtube.com","music.youtube.com" -> if(u.encodedPath=="/watch")u.parameters["v"] else null
                "youtu.be" -> u.encodedPath.removePrefix("/")
                else -> null
            }
            v?.takeIf { Regex("[A-Za-z0-9_-]{11}").matches(it) }
        }
    }
    suspend fun portrait(artistId:String): Pair<String,String>? {
        if(!valid(artistId))return null
        portraits[artistId]?.let{return it}
        val a=mb("https://musicbrainz.org/ws/2/artist/"+artistId+"?inc=url-rels&fmt=json") as JsonObject
        val q=a.arr("relations").mapNotNull{it as? JsonObject}.firstOrNull{it.str("type")=="wikidata"}?.obj("url")?.str("resource")?.substringAfterLast('/').orEmpty()
        if(!Regex("Q[0-9]+").matches(q))return null
        val entity=(request("https://www.wikidata.org/wiki/Special:EntityData/"+q+".json") as JsonObject).obj("entities").obj(q)
        val filename=(entity.obj("claims").arr("P18").firstOrNull() as? JsonObject)?.obj("mainsnak")?.obj("datavalue")?.str("value").orEmpty()
        if(filename.isBlank())return null
        val commons=request("https://commons.wikimedia.org/w/api.php?action=query&titles="+("File:"+filename).encodeURLParameter()+"&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=240&format=json") as JsonObject
        val info=(commons.obj("query").obj("pages").values.firstOrNull() as? JsonObject)?.arr("imageinfo")?.firstOrNull() as? JsonObject ?: return null
        val meta=info.obj("extmetadata"); val license=meta.obj("LicenseShortName").str("value")
        if(!(license.startsWith("CC BY")||license=="CC0"||license.equals("Public domain",true)))return null
        val author=meta.obj("Artist").str("value").replace(Regex("<[^>]*>"),"").trim()
        val image=info.str("thumburl"); val description=info.str("descriptionurl")
        if(author.isBlank()||!image.startsWith("https://upload.wikimedia.org/")||!description.startsWith("https://commons.wikimedia.org/"))return null
        return Pair(image,author+" · "+license+" · "+description).also{portraits[artistId]=it}
    }
    fun encode(items: List<CatalogItem>): String = buildJsonArray {
        items.forEach { i -> add(buildJsonObject {
            put("id",i.id);put("title",i.title);put("artist",i.artist);put("artistId",i.artistId)
            put("releaseId",i.releaseId);put("listens",i.listens);put("kind",i.kind);put("videoId",i.videoId);put("image",i.image)
        }) }
    }.toString()
    fun decode(raw: String?): List<CatalogItem> = runCatching {
        (parser.parseToJsonElement(raw ?: "[]") as JsonArray).mapNotNull { e ->
            val o=e as? JsonObject ?: return@mapNotNull null
            if(o.str("id").isBlank()||o.str("title").isBlank())null else CatalogItem(o.str("id"),o.str("title"),o.str("artist"),o.str("artistId"),o.str("releaseId"),o.num("listens"),o.str("kind"),o.str("videoId"),o.str("image"))
        }.distinctBy{it.key}
    }.getOrDefault(emptyList())
    fun rank(items: List<CatalogItem>, favorites: Set<String>, hidden: Set<String>, recent: List<String>): List<CatalogItem> {
        val max = items.maxOfOrNull { it.listens }?.coerceAtLeast(1L) ?: 1L
        val sorted=items.filter { it.id !in hidden && it.artistId !in hidden }.sortedByDescending {
            (if(it.artistId in favorites) 0.40 else 0.0) +
            (if(it.id in recent) 0.15 else 0.0) +
            0.35*it.listens.toDouble()/max +
            (if(it.id !in recent)0.10 else 0.0)
        }
        val count=mutableMapOf<String,Int>()
        return sorted.filter { val key=it.artistId.ifBlank{it.artist.ifBlank{it.id}}; val n=count[key]?:0;count[key]=n+1;n<3 }
    }
}
