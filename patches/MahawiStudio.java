// GPL-3.0-or-later. Same app, same foreground service, explicit studio origin.
package com.maxrave.simpmusic;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URI;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

final class MahawiStudio {
    static String origin(String value) throws Exception {
        URI u = new URI(value.trim());
        if (!"https".equals(u.getScheme()) || u.getHost()==null || u.getUserInfo()!=null ||
                u.getQuery()!=null || u.getFragment()!=null ||
                !(u.getPath().isEmpty() || u.getPath().equals("/"))) throw new IllegalArgumentException();
        return "https://"+u.getRawAuthority();
    }
    static boolean valid(Uri uri) {
        try {
            String base=origin("https://"+uri.getEncodedAuthority());
            return uri.toString().matches(java.util.regex.Pattern.quote(base)+"/audio/[a-f0-9]{32}");
        } catch (Exception error) { return false; }
    }
    static void open(MahawiCompanion app) {
        LinearLayout list=app.column();
        EditText address=new EditText(app.activity);
        address.setSingleLine(true);
        address.setTextColor(Color.WHITE);
        address.setHintTextColor(0xffe8bbd0);
        address.setHint("https://music.example.org");
        address.setText(app.prefs.getString("studio_url",""));
        list.addView(address);
        app.button(list,"Offline music",()->MahawiOffline.show(app));
        TextView status=app.text("Enter your MahawiPlay server address. Only public studio songs are listed.");
        LinearLayout results=app.column();
        app.button(list,"Load studio",()->{
            final String base;
            try { base=origin(address.getText().toString()); }
            catch(Exception e){status.setText("Enter an HTTPS origin without a path.");return;}
            results.removeAllViews();
            status.setText("Loading…");
            results.setTag(base);
            MahawiCompanion.IO.execute(()->{
                try {
                    JSONArray songs=load(base);
                    MahawiCompanion.UI.post(()->{
                        if(!app.active || !base.equals(results.getTag()))return;
                        app.prefs.edit().putString("studio_url",base).apply();
                        status.setText(songs.length()+" songs · Studio");
                        results.removeAllViews();
                        app.button(results,"Open web dashboard and rooms",()->app.activity.startActivity(
                            new Intent(Intent.ACTION_VIEW,Uri.parse(base+"/"))));
                        for(int i=0;i<Math.min(200,songs.length());i++){
                            JSONObject song=songs.optJSONObject(i);
                            if(song==null || !song.optString("id").matches("[a-f0-9]{32}"))continue;
                            String label=song.optString("title")+" · "+song.optString("artist");
                            app.button(results,label+"\n"+song.optString("license"),()->{
                                Intent play=new Intent(app.activity,MahawiLocalService.class)
                                    .setData(Uri.parse(base+"/audio/"+song.optString("id")))
                                    .putExtra("label",label);
                                String art=song.optString("art");
                                if(art.startsWith("data:image/webp;base64,")&&art.length()<=100000){
                                    try{play.putExtra("art",android.util.Base64.decode(art.substring(23),android.util.Base64.DEFAULT));}
                                    catch(IllegalArgumentException ignored){}
                                }
                                app.activity.startForegroundService(play);
                            });
                            if(song.optBoolean("offline"))app.button(results,"Save offline",()->
                                MahawiOffline.save(app,base,song.optString("id"),label,status));
                        }
                    });
                } catch(Exception e){
                    MahawiCompanion.UI.post(()->status.setText("Cannot read this studio. Check the server and HTTPS certificate."));
                }
            });
        });
        list.addView(status);
        list.addView(results);
        app.show("Studio",list);
    }
    private static JSONArray load(String base) throws Exception {
        HttpsURLConnection c=(HttpsURLConnection)new URL(base+"/api/catalog").openConnection();
        c.setConnectTimeout(7000);
        c.setReadTimeout(12000);
        c.setInstanceFollowRedirects(false);
        try {
            if(c.getResponseCode()!=200)throw new IllegalArgumentException();
            try(InputStream input=c.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] b=new byte[8192];
                int count;
                while((count=input.read(b))!=-1){
                    if(out.size()+count>10000000)throw new IllegalArgumentException();
                    out.write(b,0,count);
                }
                return new JSONObject(out.toString("UTF-8")).getJSONArray("songs");
            }
        }finally{c.disconnect();}
    }
}
