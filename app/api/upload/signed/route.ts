import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { getSupabaseAdminClient } from '@/lib/supabase';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/adminAuth';

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv', '.ogg']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif']);

export async function POST(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isAdmin = await verifyAdminSessionToken(sessionToken);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const rawName = typeof body?.fileName === 'string' ? body.fileName.trim() : '';
    const contentType = typeof body?.contentType === 'string' ? body.contentType.trim().toLowerCase() : '';
    const folder = (typeof body?.folder === 'string' ? body.folder.replace(/[^a-zA-Z0-9_-]/g, '') : '') || 'banners';

    if (!rawName) {
      return NextResponse.json({ error: 'fileName is required' }, { status: 400 });
    }

    const rawExt = path.extname(rawName).toLowerCase();
    const isVideo = contentType.startsWith('video/') || ALLOWED_VIDEO_EXTS.has(rawExt);
    const isImage = contentType.startsWith('image/') || ALLOWED_IMAGE_EXTS.has(rawExt);

    if (!isVideo && !isImage) {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload an image or MP4/WebM/MOV video.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase storage is not configured' }, { status: 503 });
    }

    const ext = rawExt || (isVideo ? '.mp4' : '.jpg');
    const cleanBase = path.basename(rawName, rawExt).replace(/[^\w-]/g, '_').slice(0, 30) || 'banner';
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${cleanBase}${ext}`;
    const storagePath = `${folder}/${fileName}`;

    // 'images' bucket is public and has no restrictive MIME allowlist, so it supports MP4/WebM/MOV videos
    const bucketName = isVideo ? 'images' : 'image';

    const { data, error } = await supabase.storage.from(bucketName).createSignedUploadUrl(storagePath);
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Could not create signed upload URL' },
        { status: 500 }
      );
    }

    const { data: pubData } = supabase.storage.from(bucketName).getPublicUrl(storagePath);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
      bucket: bucketName,
      publicUrl: pubData.publicUrl,
      isVideo,
    });
  } catch (err: any) {
    console.error('Signed upload error:', err);
    return NextResponse.json({ error: err?.message || 'Signed upload preparation failed' }, { status: 500 });
  }
}
