// GPL-3.0-or-later. Only the studio's explicitly authorized offline endpoint.
package com.maxrave.simpmusic;

import android.app.AlertDialog;
import android.content.*;
import android.net.Uri;
import android.widget.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import java.io.*;
import java.net.URL;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;

final class MahawiOffline {
    static File file(Context c,String id) {
        if(id==null || !id.matches("[a-f0-9]{32}"))throw new IllegalArgumentException();
        return new File(c.getNoBackupFilesDir(),"studio-"+id);
    }
    static SharedPreferences index(Context c){return c.getSharedPreferences("mahawi_downloads",0);}
    static List<String> keys(Context c){
        List<String> out=new ArrayList<>();
        for(String id:index(c).getAll().keySet())
            if(id.matches("[a-f0-9]{32}")&&file(c,id).isFile())out.add(id);
        Collections.sort(out);
        return out;
    }
    static void play(Context c,String key){
        if(!file(c,key).isFile())return;
        c.startForegroundService(new Intent(c,MahawiLocalService.class)
            .setData(Uri.parse("mahawi-offline://studio/"+key)));
    }
    static void show(MahawiCompanion app){
        LinearLayout list=app.column();
        List<String> ids=keys(app.activity);
        list.addView(app.text(ids.size()+" saved recordings"));
        for(String id:ids){
            String label=index(app.activity).getString(id,"Saved song");
            app.button(list,label,()->play(app.activity,id));
            app.button(list,"Delete local copy",()->new AlertDialog.Builder(app.activity)
                .setMessage("Remove "+label+" from this phone?")
                .setNegativeButton("Cancel",null)
                .setPositiveButton("Remove",(d,w)->{
                    if(file(app.activity,id).delete())index(app.activity).edit().remove(id).apply();
                    show(app);
                }).show());
        }
        app.show("Offline music",list);
    }
    static void save(MahawiCompanion app,String base,String id,String label,TextView status){
        status.setText("Saving "+label);
        MahawiCompanion.IO.execute(()->{
            Context c=app.activity.getApplicationContext();
            File target=file(c,id),part=new File(target.getPath()+".part");
            HttpsURLConnection connection=null;
            try {
                if(target.exists())throw new IOException();
                connection=(HttpsURLConnection)new URL(MahawiStudio.origin(base)+"/offline/"+id).openConnection();
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(15000);
                long length=connection.getContentLengthLong();
                if(connection.getResponseCode()!=200 || length<44 || length>33554432 ||
                    !Arrays.asList("audio/wav","audio/mpeg").contains(connection.getContentType()))throw new IOException();
                try(InputStream in=connection.getInputStream();FileOutputStream out=new FileOutputStream(part)){
                    byte[] buffer=new byte[32768]; long received=0;
                    for(int n;(n=in.read(buffer))!=-1;){
                        if((received+=n)>length)throw new IOException();
                        out.write(buffer,0,n);
                    }
                    if(received!=length)throw new IOException();
                }
                if(!part.renameTo(target))throw new IOException();
                index(c).edit().putString(id,label).apply();
                MahawiCompanion.UI.post(()->status.setText("Saved · "+label));
            }catch(Exception e){
                MahawiCompanion.UI.post(()->status.setText(target.exists()?"Already saved":"Save failed. Check permission, network and storage."));
            }finally{
                if(connection!=null)connection.disconnect();
                part.delete();
            }
        });
    }
    static Bitmap artwork(Context c,Uri uri,byte[] supplied){
        MediaMetadataRetriever r=new MediaMetadataRetriever();
        try{
            if(supplied==null){
                if("content".equals(uri.getScheme()))r.setDataSource(c,uri);
                else if("mahawi-offline".equals(uri.getScheme()))r.setDataSource(file(c,uri.getLastPathSegment()).getPath());
                else return null;
                supplied=r.getEmbeddedPicture();
            }
            if(supplied==null||supplied.length>4000000)return null;
            BitmapFactory.Options o=new BitmapFactory.Options();
            o.inJustDecodeBounds=true;
            BitmapFactory.decodeByteArray(supplied,0,supplied.length,o);
            o.inJustDecodeBounds=false;o.inSampleSize=1;
            while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>512)o.inSampleSize*=2;
            return BitmapFactory.decodeByteArray(supplied,0,supplied.length,o);
        }catch(Exception ignored){return null;}
        finally{try{r.release();}catch(Exception ignored){}}
    }
}
