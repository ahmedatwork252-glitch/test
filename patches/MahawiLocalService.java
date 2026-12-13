// GPL-3.0-or-later. Integrated in the existing SimpMusic Android application.
package com.maxrave.simpmusic;

import android.app.*;
import android.content.*;
import android.media.*;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.database.Cursor;

public final class MahawiLocalService extends Service {
    private static final String CHANNEL = "mahawi_local";
    private static final int ID = 4187;
    private MediaPlayer player;
    private MediaSession session;
    private AudioManager manager;
    private AudioFocusRequest focus;
    private boolean ready;
    private String title = "MahawiPlay";
    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) { pause(); }
    };
    @Override public IBinder onBind(Intent intent) { return null; }
    @Override public void onCreate() {
        super.onCreate();
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(CHANNEL,"MahawiPlay audio",NotificationManager.IMPORTANCE_LOW));
        manager = getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setOnAudioFocusChangeListener(change -> { if (change < 0) pause(); }).build();
        session = new MediaSession(this,CHANNEL);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { resume(); }
            @Override public void onPause() { pause(); }
            @Override public void onStop() { stopSelf(); }
            @Override public void onSeekTo(long position) {
                if (ready) {
                    player.seekTo(Math.max(0, Math.min(position,player.getDuration())),MediaPlayer.SEEK_CLOSEST);
                    publish();
                }
            }
        });
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(noisy,filter,Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(noisy,filter);
    }
    private PendingIntent action(String name) {
        return PendingIntent.getService(this,0,new Intent(this,MahawiLocalService.class)
            .setAction(name),PendingIntent.FLAG_IMMUTABLE);
    }
    private void publish() {
        boolean playing = ready && player.isPlaying();
        session.setPlaybackState(new PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE |
                PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_STOP)
            .setState(!ready ? PlaybackState.STATE_BUFFERING :
                playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                ready ? player.getCurrentPosition() : 0,playing ? 1f : 0f).build());
        Notification n = new Notification.Builder(this,CHANNEL)
            .setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(title)
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0,1))
            .addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "Pause" : "Play",action(playing ? "pause" : "play"))
            .addAction(android.R.drawable.ic_menu_close_clear_cancel,"Stop",action("stop"))
            .setOnlyAlertOnce(true).setOngoing(playing).build();
        startForeground(ID,n);
    }
    private void pause() {
        if (ready && player.isPlaying()) {
            player.pause();
            manager.abandonAudioFocusRequest(focus);
            publish();
        }
    }
    private void resume() {
        if (ready && manager.requestAudioFocus(focus)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            player.start();
            publish();
        }
    }
    @Override public int onStartCommand(Intent intent,int flags,int id) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri == null) {
            if (player == null || "stop".equals(intent.getAction())) stopSelf();
            else if ("pause".equals(intent.getAction())) pause();
            else resume();
            return START_NOT_STICKY;
        }
        ready=false;
        if (player!=null) player.release();
        player=new MediaPlayer();
        publish();
        try {
            boolean studio=MahawiStudio.valid(uri);
            if (studio) {
                title=intent.getStringExtra("label");
            } else {
            if (!"content".equals(uri.getScheme()) ||
                !String.valueOf(getContentResolver().getType(uri)).startsWith("audio/"))
                throw new IllegalArgumentException();
            title="MahawiPlay";
            try (Cursor c=getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)) {
                if (c!=null && c.moveToFirst()) title=c.getString(0);
            }
            }
            player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            player.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);
            player.setOnPreparedListener(p -> {
                if (p!=player) return;
                ready=true;
                session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,title)
                    .putLong(MediaMetadata.METADATA_KEY_DURATION,p.getDuration()).build());
                session.setActive(true);
                publish();
                resume();
            });
            player.setOnErrorListener((p,what,extra)->{stopSelf(id);return true;});
            player.setOnCompletionListener(p->stopSelf(id));
            if(studio) {
                java.util.Map<String,String> headers=new java.util.HashMap<>();
                headers.put("android-allow-cross-domain-redirect","0");
                player.setDataSource(uri.toString(),headers);
            } else try (android.content.res.AssetFileDescriptor fd=getContentResolver().openAssetFileDescriptor(uri,"r")) {
                if(fd==null) throw new IllegalArgumentException();
                player.setDataSource(fd);
            }
            player.prepareAsync();
        } catch (Exception error) { stopSelf(id); }
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() {
        ready=false;
        unregisterReceiver(noisy);
        manager.abandonAudioFocusRequest(focus);
        if(player!=null)player.release();
        session.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
