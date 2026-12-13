/* GPL-3.0-or-later. Deterministic unit tests only; no fake live provider responses. */
package com.maxrave.simpmusic.ui.screen.home

import kotlin.test.*
import kotlinx.serialization.json.Json

class MahawiCatalogTest {
    private val id="00000000-0000-4000-8000-000000000001"
    @Test fun cachedRecordsRoundTrip() {
        val sample=listOf(CatalogItem(id,"اختبار","Artist",id,kind="track"))
        assertEquals(sample,MahawiCatalog.decode(MahawiCatalog.encode(sample)))
        assertEquals(emptyList(),MahawiCatalog.decode("invalid"))
    }
    @Test fun rankingHidesBlockedAndLimitsRepetition(){
        val source=(1..8).map{CatalogItem(it.toString(),"Test "+it,"Artist",id,listens=it.toLong())}
        val other=CatalogItem("other","Other","Different","other",listens=1)
        val result=MahawiCatalog.rank(source+other,setOf(id),setOf("8"),emptyList())
        assertFalse(result.any{it.id=="8"})
        assertEquals(3,result.count{it.artistId==id})
        assertTrue(result.contains(other))
    }
    @Test fun chartRequiresIdentifiersAndDeduplicates(){
        val input=Json.parseToJsonElement("""{"payload":{"artists":[{"artist_mbid":"$id","artist_name":"Fixture","listen_count":4},{"artist_mbid":"$id","artist_name":"Duplicate"},{"artist_mbid":null,"artist_name":"No identifier"}]}}""")
        val parsed=MahawiCatalog.parseChart(input,"artist")
        assertEquals(1,parsed.size)
        assertEquals(id,parsed.single().id)
        assertEquals(4L,parsed.single().listens)
        assertFails{MahawiCatalog.parseChart(Json.parseToJsonElement("{}"),"artist")}
    }
}
