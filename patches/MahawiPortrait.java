/* MahawiPlay additions, GPL-3.0-or-later. */
package com.maxrave.simpmusic;
import android.app.Activity;
import android.graphics.*;
import android.net.Uri;
import android.text.Html;
import android.view.View;
import android.widget.*;
import java.net.*;
import java.io.*;
import java.util.concurrent.*;
import org.json.*;

final class MahawiPortrait {
    static final ExecutorService PHOTOS=Executors.newSingleThreadExecutor();
    static long lastMb;
    static synchronized String musicBrainz(String url)throws Exception {
        long wait=1100-(android.os.SystemClock.elapsedRealtime()-lastMb);if(wait>0)Thread.sleep(wait);
        try{return MahawiCompanion.get(url);}finally{lastMb=android.os.SystemClock.elapsedRealtime();}
    }
    static void load(Activity a,String name,String id,ImageView photo,TextView credit){
        Bitmap placeholder=Bitmap.createBitmap(240,240,Bitmap.Config.ARGB_8888);Canvas cv=new Canvas(placeholder);cv.drawColor(0xff503348);Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);pen.setColor(0xffffc6de);pen.setTextSize(88);pen.setTextAlign(Paint.Align.CENTER);String initial=name.isEmpty()?"♪":name.substring(0,name.offsetByCodePoints(0,1));cv.drawText(initial,120,120-(pen.ascent()+pen.descent())/2,pen);photo.setImageBitmap(placeholder);
        PHOTOS.execute(()->{try {
            String resolved=id;
            if(resolved==null||!resolved.matches("[0-9a-fA-F-]{36}")){
                JSONArray candidates=new JSONObject(musicBrainz("https://musicbrainz.org/ws/2/artist/?query="+Uri.encode(name)+"&fmt=json&limit=8")).optJSONArray("artists");resolved="";if(candidates==null)return;
                for(int i=0;i<candidates.length();i++){JSONObject item=candidates.optJSONObject(i);if(item!=null&&name.equalsIgnoreCase(item.optString("name"))){if(!resolved.isEmpty())return;resolved=item.optString("id");}}
                if(!resolved.matches("[0-9a-fA-F-]{36}"))return;
            }
            JSONObject artist=new JSONObject(musicBrainz("https://musicbrainz.org/ws/2/artist/"+resolved+"?inc=url-rels&fmt=json"));
            JSONArray rel=artist.optJSONArray("relations");String qid="";
            if(rel==null)return;
            for(int i=0;i<rel.length();i++){JSONObject r=rel.optJSONObject(i);if(r==null||!"wikidata".equals(r.optString("type")))continue;JSONObject url=r.optJSONObject("url");if(url==null)continue;String u=url.optString("resource");String q=Uri.parse(u).getLastPathSegment();if(q!=null&&q.matches("Q[0-9]+")){qid=q;break;}}
            if(qid.isEmpty())return;
            JSONObject ent=new JSONObject(MahawiCompanion.get("https://www.wikidata.org/wiki/Special:EntityData/"+qid+".json")).getJSONObject("entities").getJSONObject(qid);
            JSONArray imgs=ent.getJSONObject("claims").optJSONArray("P18");if(imgs==null||imgs.length()==0)return;
            String filename=imgs.getJSONObject(0).getJSONObject("mainsnak").getJSONObject("datavalue").getString("value");
            JSONObject pages=new JSONObject(MahawiCompanion.get("https://commons.wikimedia.org/w/api.php?action=query&titles="+Uri.encode("File:"+filename)+"&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=240&format=json")).getJSONObject("query").getJSONObject("pages");
            JSONObject info=pages.getJSONObject(pages.keys().next()).getJSONArray("imageinfo").getJSONObject(0);JSONObject meta=info.getJSONObject("extmetadata");
            String license=metaValue(meta,"LicenseShortName");String author=Html.fromHtml(metaValue(meta,"Artist"),Html.FROM_HTML_MODE_LEGACY).toString().trim();
            if(author.isEmpty()||!(license.startsWith("CC BY")||license.equals("CC0")||license.equalsIgnoreCase("Public domain")))return;
            String url=info.optString("thumburl");if(!url.startsWith("https://upload.wikimedia.org/"))return;
            HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();c.setConnectTimeout(7000);c.setReadTimeout(7000);c.setRequestProperty("User-Agent","MahawiPlay/7 (artist portrait viewer)");
            Bitmap bitmap;try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>1500000)return;}byte[] data=out.toByteArray();bitmap=BitmapFactory.decodeByteArray(data,0,data.length);}finally{c.disconnect();}
            if(bitmap==null)return;
            String attribution=author+" · "+license;String file=info.optString("descriptionurl");
            a.runOnUiThread(()->{if(a.isFinishing()||!photo.isAttachedToWindow())return;photo.setImageBitmap(bitmap);credit.setText(attribution);credit.setVisibility(View.VISIBLE);if(file.startsWith("https://commons.wikimedia.org/"))credit.setOnClickListener(v->a.startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,Uri.parse(file))));});
        }catch(Exception ignored){}});
    }
    static String metaValue(JSONObject o,String key){JSONObject m=o.optJSONObject(key);return m==null?"":m.optString("value","");}
}
