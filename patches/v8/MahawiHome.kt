/* MahawiPlay independent home, GPL-3.0-or-later. */
package com.maxrave.simpmusic.ui.screen.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavController
import coil3.compose.AsyncImage
import com.maxrave.domain.manager.DataStoreManager
import com.maxrave.simpmusic.viewModel.SharedViewModel
import com.maxrave.simpmusic.ui.navigation.destination.home.*
import com.maxrave.simpmusic.ui.navigation.destination.search.SearchDestination
import com.maxrave.simpmusic.ui.navigation.destination.library.LibraryDynamicPlaylistDestination
import com.maxrave.simpmusic.ui.screen.library.LibraryDynamicPlaylistType
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.first
import com.maxrave.domain.repository.SearchRepository
import com.maxrave.domain.repository.SongRepository
import com.maxrave.domain.repository.LocalPlaylistRepository
import com.maxrave.domain.data.entities.SongEntity
import com.maxrave.simpmusic.ui.navigation.destination.list.LocalPlaylistDestination
import com.maxrave.domain.utils.Resource
import org.koin.compose.koinInject

private val Pink=Color(0xFFFF4D94)
private val Soft=Color(0xFFFFB6D5)
private val Night=Color(0xFF121212)
private val CardColor=Color(0xFF181818)
private val Secondary=Color(0xFFB3B3B3)

@Composable
internal fun MahawiHome(navController: NavController, player: SharedViewModel) {
    val store: DataStoreManager = koinInject()
    val searchProvider: SearchRepository = koinInject()
    val songs: SongRepository = koinInject()
    val playlists: LocalPlaylistRepository = koinInject()
    val localPlaylists by remember(playlists){playlists.getAllLocalPlaylists()}.collectAsStateWithLifecycle(initialValue=emptyList())
    val topLocal by remember(songs){songs.getMostPlayedSongs()}.collectAsStateWithLifecycle(initialValue=emptyList())
    val likedLocal by remember(songs){songs.getLikedSongs()}.collectAsStateWithLifecycle(initialValue=emptyList())
    val downloadedLocal by remember(songs){songs.getDownloadedSongs()}.collectAsStateWithLifecycle(initialValue=null)
    var playlistTitle by remember{mutableStateOf("")}
    val scope=rememberCoroutineScope()
    var artists by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var tracks by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var favorites by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var saved by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var recent by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var hidden by remember { mutableStateOf(emptySet<String>()) }
    var page by remember { mutableStateOf("Home") }
    var selected by remember { mutableStateOf<CatalogItem?>(null) }
    var discography by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var search by remember { mutableStateOf("") }
    var matches by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var songMatches by remember { mutableStateOf(emptyList<CatalogItem>()) }
    var searching by remember { mutableStateOf(false) }
    var refresh by remember { mutableIntStateOf(0) }
    var busy by remember { mutableStateOf(true) }
    var status by remember { mutableStateOf("") }
    var notice by remember { mutableStateOf("") }
    var picking by remember { mutableStateOf(false) }
    var ready by remember { mutableStateOf(false) }
    var playJob by remember { mutableStateOf<Job?>(null) }
    suspend fun load(key:String)=MahawiCatalog.decode(store.getString("mahawi8_"+key).first())
    suspend fun save(key:String, list:List<CatalogItem>)=store.putString("mahawi8_"+key,MahawiCatalog.encode(list))
    LaunchedEffect(Unit) {
        favorites=load("favorites");saved=load("saved");recent=load("recent");hidden=load("hidden").map{it.id}.toSet()
        picking=store.getString("mahawi8_onboarded").first()!="yes"
        ready=true
    }
    LaunchedEffect(refresh) {
        busy=true;status=""
        artists=load("artists");tracks=load("tracks")
        supervisorScope {
            val a=async{try{MahawiCatalog.chart("artist")}catch(e:CancellationException){throw e}catch(e:Exception){null}}
            val t=async{try{MahawiCatalog.chart("track")}catch(e:CancellationException){throw e}catch(e:Exception){null}}
            val aa=a.await();val tt=t.await()
            if(!aa.isNullOrEmpty()){artists=aa;save("artists",aa)}
            if(!tt.isNullOrEmpty()){tracks=tt;save("tracks",tt)}
            status=if(aa.isNullOrEmpty()||tt.isNullOrEmpty()) {
                if(artists.isNotEmpty()||tracks.isNotEmpty())"Some catalog feeds are unavailable · showing saved data"
                else "Catalog unavailable. Local library and native search are still available."
            } else ""
        };busy=false
    }
    LaunchedEffect(search,page,picking) {
        if(search.trim().length<2){matches=emptyList();songMatches=emptyList();searching=false;return@LaunchedEffect}
        if(page=="Songs"&&!picking){
            searching=true;delay(450)
            try{
                val result=withTimeout(18000){searchProvider.getSearchDataSong(search.trim()).first{it is Resource.Success || it is Resource.Error}}
                if(result is Resource.Success){
                    songMatches=result.data.orEmpty().mapNotNull{t->val name=t.title.orEmpty();if(name.isBlank()||t.videoId.isBlank())null else CatalogItem("yt:"+t.videoId,name,t.artists.orEmpty().joinToString(", "){it.name},videoId=t.videoId,image=t.thumbnails?.lastOrNull()?.url.orEmpty())}.distinctBy{it.id}
                    save("song_search",songMatches);notice=""
                }else{songMatches=load("song_search").filter{(it.title+" "+it.artist).contains(search,true)};notice="Playback provider search unavailable; showing saved matching results."}
            }catch(e:CancellationException){if(e is TimeoutCancellationException){notice="Search timed out";songMatches=load("song_search").filter{(it.title+" "+it.artist).contains(search,true)}}else throw e}
            catch(e:Exception){songMatches=load("song_search").filter{(it.title+" "+it.artist).contains(search,true)};notice="Search unavailable; showing saved matching results."}
            finally{searching=false}
            return@LaunchedEffect
        }
        searching=true;delay(450)
        try { matches=MahawiCatalog.searchArtists(search.trim());save("artist_search",matches) }
        catch(e:CancellationException){throw e}
        catch(e:Exception){matches=(artists+favorites+load("artist_search")).distinctBy{it.id}.filter{it.title.contains(search,true)};notice="Showing matching saved artists"}
        finally {searching=false}
    }
    LaunchedEffect(selected) {
        val a=selected ?: return@LaunchedEffect
        discography=load("artist_"+a.id);notice=""
        try { val list=MahawiCatalog.artistTracks(a);if(list.isNotEmpty()){discography=list;save("artist_"+a.id,list)} }
        catch(e:CancellationException){throw e}
        catch(e:Exception){notice="Artist recordings unavailable; showing saved results."}
    }
    fun toggleArtist(item:CatalogItem) {
        favorites=if(favorites.any{it.id==item.id})favorites.filterNot{it.id==item.id} else (favorites+item).takeLast(100)
        val snapshot=favorites;scope.launch{save("favorites",snapshot)}
    }
    fun toggleSave(item:CatalogItem) {
        saved=if(saved.any{it.id==item.id})saved.filterNot{it.id==item.id} else (saved+item).takeLast(500)
        val snapshot=saved;scope.launch{save("saved",snapshot)}
    }
    fun play(item:CatalogItem) {
        playJob?.cancel();playJob=scope.launch {
            notice="Checking a linked playback source…"
            try {
                val id=item.videoId.ifBlank{load("source_"+item.id).firstOrNull()?.videoId.orEmpty()}.ifBlank{MahawiCatalog.resolveVideo(item).orEmpty()}
                if(id.isBlank()){selected=null;page="Songs";search=item.title+" "+item.artist;notice="No catalog-linked recording. Choose a matching provider result.";return@launch}
                val resolved=item.copy(videoId=id);save("source_"+item.id,listOf(resolved))
                recent=(listOf(resolved)+recent.filterNot{it.id==item.id}).take(80);save("recent",recent)
                player.loadSharedMediaItem(id)
                notice="Playback requested · availability depends on the music provider."
            }catch(e:CancellationException){throw e}catch(e:Exception){if(item.videoId.isBlank()){selected=null;page="Songs";search=item.title+" "+item.artist};notice="Could not check the playback source. Try native Search or saved audio."}
        }
    }
    val picks=MahawiCatalog.rank(tracks,favorites.map{it.id}.toSet(),hidden,recent.map{it.id})
    val scheme=MaterialTheme.colorScheme
    val dark=scheme.background.red+scheme.background.green+scheme.background.blue < 1.5f
    MaterialTheme(colorScheme=if(dark) darkColorScheme(primary=Pink,onPrimary=Night,background=Night,surface=CardColor,onSurface=Color.White,onBackground=Color.White,surfaceVariant=CardColor,onSurfaceVariant=Secondary) else lightColorScheme(primary=Color(0xFFD92B71),onPrimary=Color.White,background=Color(0xFFFFFBFC),surface=Color(0xFFFFF0F5))) {
        val colors=MaterialTheme.colorScheme
        LazyColumn(Modifier.fillMaxSize().background(colors.background),contentPadding=PaddingValues(start=16.dp,end=16.dp,top=16.dp,bottom=160.dp),verticalArrangement=Arrangement.spacedBy(16.dp)) {
            item {
                Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("MahawiPlay",style=MaterialTheme.typography.headlineSmall,fontWeight=FontWeight.ExtraBold)
                    }
                    TextButton(onClick={navController.navigate(NotificationDestination)}){Text("Inbox")}
                    TextButton(onClick={navController.navigate(SettingsDestination)}){Text("Settings")}
                }
            }
            item {
                LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                    items(listOf("Home","Encyclopedia","Songs","Playlists","Mahawi Chart","Saved")){tab->
                        FilterChip(selected=page==tab,onClick={page=tab;selected=null;search="";notice=""},label={Text(tab)})
                    }
                }
            }
            if(notice.isNotBlank())item{Text(notice,color=colors.onSurfaceVariant,style=MaterialTheme.typography.bodySmall)}
            if(ready&&picking) {
                item {Text("Choose your favorite artists",style=MaterialTheme.typography.headlineSmall,fontWeight=FontWeight.Bold);Text("Select artists from the catalog, or search for more.",color=colors.onSurfaceVariant)}
                item {OutlinedTextField(search,{search=it},Modifier.fillMaxWidth(),singleLine=true,label={Text("Find an artist")})}
                val options=if(search.length>=2)matches else (favorites+artists).distinctBy{it.id}
                items(options.chunked(3)){group->Row(horizontalArrangement=Arrangement.spacedBy(10.dp),modifier=Modifier.fillMaxWidth()){group.forEach{a->Box(Modifier.weight(1f)){ArtistCard(a,favorites.any{it.id==a.id}){toggleArtist(a)}}};repeat(3-group.size){Spacer(Modifier.weight(1f))}}}
                item {
                    if(searching||busy)LinearProgressIndicator(Modifier.fillMaxWidth())
                    if(options.isEmpty())Text("No artists loaded. Retry the catalog or continue with your local library.")
                    Button(onClick={picking=false;search="";scope.launch{store.putString("mahawi8_onboarded","yes")}},modifier=Modifier.fillMaxWidth()){Text(if(favorites.isEmpty())"Continue without favorites" else "Continue · "+favorites.size+" selected")}
                }
            } else if(selected!=null) {
                val a=selected!!
                item {TextButton(onClick={selected=null;notice=""}){Text("‹ Back to artists")};ArtistCard(a,favorites.any{it.id==a.id}){toggleArtist(a)};Text("Recordings",style=MaterialTheme.typography.titleLarge);Text("MusicBrainz metadata · playback checked when requested",style=MaterialTheme.typography.bodySmall,color=colors.onSurfaceVariant)}
                items(discography,key={it.key}){track->TrackRow(track,saved.any{it.id==track.id},{play(track)},{toggleSave(track)})}
                if(discography.isEmpty())item{Text("No cached recordings yet.")}
            } else if(page=="Encyclopedia") {
                item{OutlinedTextField(search,{search=it},Modifier.fillMaxWidth(),singleLine=true,label={Text("Search artists")})}
                val options=if(search.length>=2)matches else (favorites+artists).distinctBy{it.id}
                items(options.chunked(3)){group->Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(10.dp)){group.forEach{a->Box(Modifier.weight(1f)){ArtistCard(a,favorites.any{it.id==a.id}){selected=a}}};repeat(3-group.size){Spacer(Modifier.weight(1f))}}}
                if(searching)item{LinearProgressIndicator(Modifier.fillMaxWidth())}
                item{TextButton(onClick={picking=true}){Text("Edit favorite artists")}}
            } else if(page=="Playlists") {
                item{Text("Your playlists",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
                    Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
                        OutlinedTextField(playlistTitle,{playlistTitle=it},Modifier.weight(1f),singleLine=true,label={Text("New playlist name")})
                        TextButton(enabled=playlistTitle.isNotBlank(),onClick={player.createLocalPlaylist(playlistTitle.trim());playlistTitle=""}){Text("Create")}
                    }
                }
                items(localPlaylists,key={it.id}){p->
                    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(6.dp)).background(colors.surface).clickable{navController.navigate(LocalPlaylistDestination(p.id))}.padding(14.dp),verticalAlignment=Alignment.CenterVertically){
                        if(!p.thumbnail.isNullOrBlank())AsyncImage(p.thumbnail,p.title,Modifier.size(54.dp).clip(RoundedCornerShape(6.dp)),contentScale=ContentScale.Crop)
                        else Box(Modifier.size(54.dp).background(colors.surfaceVariant,RoundedCornerShape(6.dp)),contentAlignment=Alignment.Center){Text("♪",color=Pink)}
                        Spacer(Modifier.width(14.dp));Text(p.title,modifier=Modifier.weight(1f));Text("›",color=colors.onSurfaceVariant)
                    }
                }
                if(localPlaylists.isEmpty())item{Text("Create your first playlist, then add songs using the existing player or library controls.")}
            } else if(page=="Songs") {
                item{OutlinedTextField(search,{search=it},Modifier.fillMaxWidth(),singleLine=true,label={Text("Search songs")})}
                items(songMatches,key={it.key}){t->TrackRow(t,saved.any{it.id==t.id},{play(t)},{toggleSave(t)})}
                if(searching)item{LinearProgressIndicator(Modifier.fillMaxWidth())}
                if(!searching&&search.length>=2&&songMatches.isEmpty())item{Text("No matching songs returned.")}
            } else if(page=="Mahawi Chart") {
                item{Text("Mahawi Chart",style=MaterialTheme.typography.headlineMedium,fontWeight=FontWeight.Bold);Text("Monthly listens on ListenBrainz · not global streaming counts",color=colors.onSurfaceVariant,style=MaterialTheme.typography.bodySmall)}
                item{ArtistShelf("Popular artists",artists){selected=it}}
                items(tracks,key={it.key}){t->TrackRow(t,saved.any{it.id==t.id},{play(t)},{toggleSave(t)})}
            } else if(page=="Saved") {
                item{Text("Saved catalog tracks",style=MaterialTheme.typography.titleLarge);Text("These are saved references, not downloads.",color=colors.onSurfaceVariant)}
                items(saved,key={it.key}){t->TrackRow(t,true,{play(t)},{toggleSave(t)})}
                if(saved.isEmpty())item{Text("Save songs with the heart button.")}
            } else {
                item{Row(horizontalArrangement=Arrangement.spacedBy(10.dp),modifier=Modifier.fillMaxWidth()){
                    FilledTonalButton(onClick={page="Songs"},modifier=Modifier.weight(1f)){Text("Search music")}
                    FilledTonalButton(onClick={navController.navigate(ListenTogetherDestination)},modifier=Modifier.weight(1f)){Text("Mahawi Jam")}
                }}
                if(recent.isNotEmpty()){
                    item{Text("Recently requested",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.ExtraBold)}
                    items(recent.take(8).chunked(2)){group->Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                        group.forEach{t->Row(Modifier.weight(1f).height(60.dp).clip(RoundedCornerShape(6.dp)).background(colors.surfaceVariant).clickable{play(t)},verticalAlignment=Alignment.CenterVertically){
                            if(t.image.isNotBlank())AsyncImage(t.image,t.title,Modifier.size(60.dp),contentScale=ContentScale.Crop)
                            else Box(Modifier.size(60.dp).background(colors.surface),contentAlignment=Alignment.Center){Text("Audio",style=MaterialTheme.typography.labelSmall)}
                            Text(t.title,Modifier.padding(horizontal=8.dp),maxLines=2,overflow=TextOverflow.Ellipsis,fontWeight=FontWeight.SemiBold,style=MaterialTheme.typography.bodySmall)
                        }};if(group.size==1)Spacer(Modifier.weight(1f))
                    }}
                }
                if(localPlaylists.isNotEmpty())item{
                    Column(verticalArrangement=Arrangement.spacedBy(10.dp)){
                        Text("Your playlists",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
                        LazyRow(horizontalArrangement=Arrangement.spacedBy(12.dp)){
                            items(localPlaylists.take(12),key={it.id}){p->
                                Column(Modifier.width(150.dp).clip(RoundedCornerShape(6.dp)).clickable{navController.navigate(LocalPlaylistDestination(p.id))},verticalArrangement=Arrangement.spacedBy(6.dp)){
                                    Box(Modifier.size(150.dp).background(colors.surfaceVariant,RoundedCornerShape(6.dp)),contentAlignment=Alignment.Center){if(!p.thumbnail.isNullOrBlank())AsyncImage(p.thumbnail,p.title,Modifier.fillMaxSize().clip(RoundedCornerShape(6.dp)),contentScale=ContentScale.Crop) else Text("♪",color=Pink,style=MaterialTheme.typography.headlineLarge)}
                                    Text(p.title,maxLines=2,overflow=TextOverflow.Ellipsis)
                                }
                            }
                        }
                    }
                }
                val local=(topLocal+likedLocal+downloadedLocal.orEmpty()).distinctBy{it.videoId}.take(6)
                if(local.isNotEmpty()){item{Text("From your library",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)};items(local,key={"local:"+it.videoId}){s->val t=CatalogItem("local:"+s.videoId,s.title,s.artistName.orEmpty().joinToString(", "),videoId=s.videoId,image=s.thumbnails.orEmpty());TrackRow(t,saved.any{it.id==t.id},{play(t)},{toggleSave(t)})}}
                if(favorites.isNotEmpty())item{ArtistShelf("Your favorite artists",favorites){selected=it}}
                if(picks.isNotEmpty()){item{Text("Made for you",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold);Text("Based on favorite artists and catalog popularity",color=colors.onSurfaceVariant,style=MaterialTheme.typography.bodySmall)};items(picks.take(8),key={"mix:"+it.id}){t->TrackRow(t,saved.any{it.id==t.id},{play(t)},{toggleSave(t)})}}
                if(artists.isNotEmpty())item{ArtistShelf("Popular artists",artists){selected=it}}
                if(tracks.isNotEmpty()){item{Text("Trending now",style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)};items(tracks.take(10),key={"chart:"+it.id}){t->TrackRow(t,saved.any{it.id==t.id},{play(t)},{toggleSave(t)})}}
                item{TextButton(onClick={page="Mahawi Chart"}){Text("Explore Mahawi Chart ›")}}
            }
            if(busy)item{LinearProgressIndicator(Modifier.fillMaxWidth())}
            if(status.isNotBlank())item{Text(status,color=colors.onSurfaceVariant);TextButton(onClick={refresh++}){Text("Refresh catalog")}}
            item{TextButton(onClick={navController.navigate(LibraryDynamicPlaylistDestination(type=LibraryDynamicPlaylistType.Downloaded.toStringParams()))}){Text("Open downloaded music")}}
            item{TextButton(onClick={navController.navigate(SearchDestination)}){Text("Open native search")}}
        }
    }
}
@Composable private fun ArtistShelf(title:String,artists:List<CatalogItem>,open:(CatalogItem)->Unit){
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        Text(title,style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
        LazyRow(horizontalArrangement=Arrangement.spacedBy(14.dp)){items(artists.take(20),key={it.key}){a->Box(Modifier.width(112.dp)){ArtistCard(a,false){open(a)}}}}
    }
}
@Composable private fun ArtistCard(a:CatalogItem,chosen:Boolean,onClick:()->Unit){
    val store:DataStoreManager=koinInject()
    val uriHandler=LocalUriHandler.current
    var image by remember(a.id){mutableStateOf(a.image)}
    var credit by remember(a.id){mutableStateOf("")}
    LaunchedEffect(a.id){
        val key="mahawi8_photo_"+a.id
        val cached=store.getString(key).first().orEmpty().split("\n",limit=2)
        if(cached.size==2&&cached[0].startsWith("https://upload.wikimedia.org/")){image=cached[0];credit=cached[1]}
        else try{MahawiCatalog.portrait(a.id)?.let{(url,attribution)->image=url;credit=attribution;store.putString(key,url+"\n"+attribution)}}catch(e:CancellationException){throw e}catch(e:Exception){}
    }
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).clickable(onClick=onClick).padding(6.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(6.dp)){
        Box(Modifier.size(88.dp).clip(CircleShape).background(if(chosen)Pink else MaterialTheme.colorScheme.surfaceVariant),contentAlignment=Alignment.Center){
            if(image.isNotBlank())AsyncImage(model=image,contentDescription=a.title,modifier=Modifier.fillMaxSize(),contentScale=ContentScale.Crop)
            else Text(a.title.take(1).uppercase(),style=MaterialTheme.typography.headlineMedium,color=if(chosen)Night else MaterialTheme.colorScheme.onSurface)
        }
        Text(a.title,maxLines=2,overflow=TextOverflow.Ellipsis,style=MaterialTheme.typography.bodyMedium,fontWeight=FontWeight.Medium)
        if(chosen)Text("Selected",color=Pink,style=MaterialTheme.typography.labelSmall)
        if(credit.isNotBlank())Text(credit.substringBeforeLast(" · "),style=MaterialTheme.typography.labelSmall,maxLines=3,overflow=TextOverflow.Ellipsis,modifier=Modifier.clickable{val url=credit.substringAfterLast(" · ");if(url.startsWith("https://commons.wikimedia.org/"))runCatching{uriHandler.openUri(url)}})
    }
}
@Composable private fun TrackRow(t:CatalogItem,saved:Boolean,play:()->Unit,save:()->Unit){
    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(6.dp)).background(MaterialTheme.colorScheme.surface).clickable(onClick=play).padding(10.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
        Box(Modifier.size(52.dp).clip(RoundedCornerShape(9.dp)).background(MaterialTheme.colorScheme.surfaceVariant),contentAlignment=Alignment.Center){if(t.image.isNotBlank())AsyncImage(model=t.image,contentDescription=t.title,modifier=Modifier.fillMaxSize(),contentScale=ContentScale.Crop) else Text("♪",color=Pink,style=MaterialTheme.typography.titleLarge)}
        Column(Modifier.weight(1f)){Text(t.title,maxLines=1,overflow=TextOverflow.Ellipsis,fontWeight=FontWeight.Medium);Text(t.artist,style=MaterialTheme.typography.bodySmall,maxLines=1,overflow=TextOverflow.Ellipsis,color=MaterialTheme.colorScheme.onSurfaceVariant);Text(if(t.videoId.isBlank())"Check source" else "Linked recording",style=MaterialTheme.typography.labelSmall,color=MaterialTheme.colorScheme.onSurfaceVariant)}
        TextButton(onClick=save){Text(if(saved)"♥" else "♡",color=Pink)}
    }
}
