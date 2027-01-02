import type { LucideIcon, LucideProps } from "lucide-react"
import {
  File, FileArchive, FileAudio, FileBox, FileChartColumn, FileCode, FileImage,
  FileSpreadsheet, FileText, FileType, FileVideo,
} from "lucide-react"
import { cn } from "../../lib/cn"
import { iconName, opticalFor, opticalViewBox } from "../../lib/optical"

/** Use badge 12, body or button 16, title 24 and large 40. Legacy size 32 maps to large. */
export type IconSize = 12 | 16 | 24 | 32 | 40 | "slot"

export interface IconProps extends Omit<LucideProps, "size" | "width" | "height" | "viewBox" | "ref"> {
  /** The lucide icon to draw, for example `PlayIcon`. */
  icon: LucideIcon
  /** A fixed slot, or "slot" (the default) for the density's icon slot. */
  size?: IconSize
}

/** Glyphs that point along the line (next, back, reply, send) or draw its start: they turn with the reading direction.
 * Ones with figures or marks to read (a numbered list, a ticked list) and playback controls stay as they are. */
export const POINTS = /^(?:(?:(?:circle|square)-)?(?:chevrons?|arrow|move|corner)-(?:[a-z]+-)*(?:left|right)(?:-[a-z-]+)?|panels?-(?:left|right)(?:-[a-z-]+)?|(?:message-(?:square|circle)-)?reply(?:-all)?|forward|(?:undo|redo)(?:-2|-dot)?|log-(?:in|out)|send(?:-horizontal)?|list|list-(?:tree|collapse|indent-(?:increase|decrease))|text|text-(?:quote|align-(?:start|end)))$/

/**
 * Draws a lucide icon in a square slot and applies the optical registry (src/lib/optical.ts). The outer box is exactly the
 * slot, so it stays on whole pixels; the calibration moves the glyph inside it. Icons in components render through this,
 * never as a bare lucide component with size classes.
 */
function Icon({ icon: Glyph, size = "slot", className, ...props }: IconProps) {
  if (size === 32) size = 40
  const name = iconName(Glyph.displayName)
  const optical = opticalFor(name, size === "slot" ? 16 : size)
  const corrected = optical.scale !== 1 || optical.dx !== 0 || optical.dy !== 0
  return (
    <Glyph
      data-slot="icon"
      data-variant={String(size)}
      {...props}
      data-icon-size={size === 40 ? "large" : size === 24 ? "title" : size === 12 ? "badge" : "body"}

      {...(corrected ? { viewBox: opticalViewBox(optical) } : {})}
      className={cn("shrink-0", size === "slot" && "size-icon-slot", name && POINTS.test(name) && "rtl:-scale-x-100", className)}
    />
  )
}

export { Icon }

const fileTypes = {
  audio: [FileAudio, "mp3 wav flac aif aiff m4a ogg opus aac midi mid wma alac"],
  video: [FileVideo, "mp4 mov m4v webm mkv avi mpeg mpg hevc mxf 3gp"],
  image: [FileImage, "png jpg jpeg jfif webp avif heic heif gif svg bmp tif tiff raw dng psd exr"],
  text: [FileText, "txt md doc docx odt rtf pdf pages srt vtt lrc"],
  spreadsheet: [FileSpreadsheet, "xls xlsx ods csv tsv numbers"],
  presentation: [FileChartColumn, "ppt pptx odp key"],
  code: [FileCode, "js ts json jsx tsx py css html xml mjs yaml yml"],
  archive: [FileArchive, "zip rar 7z tar gz tgz bz2 xz"],
  font: [FileType, "otf ttf woff woff2"],
  model: [FileBox, "obj glb gltf blend fbx stl usdz"],
  file: [File, ""],
} as const
type FileKind = keyof typeof fileTypes
const extensions = new Map<string, FileKind>()
for (const key of Object.keys(fileTypes) as FileKind[]) {
  if (key !== "file") for (const ext of fileTypes[key][1].split(" ")) extensions.set(ext, key)
}

/** No network or content sniffing. Use the media type first and the name for generic uploads. */
function fileKind(fileName = "", mimeType = ""): FileKind {
  const type = mimeType.split(";")[0].trim().toLowerCase()
  const top = type.split("/")[0]
  if (top === "image" || top === "video" || top === "audio" || top === "font" || top === "model") return top
  if (/spreadsheet|excel|csv|tab-separated/.test(type)) return "spreadsheet"
  if (/presentation|powerpoint/.test(type)) return "presentation"
  if (/zip|rar|compressed|archive|x-tar/.test(type)) return "archive"
  if (/json|javascript|html|xml|yaml/.test(type)) return "code"
  if (/pdf|word|opendocument.text/.test(type)) return "text"
  const ext = /\.([a-z0-9]+)$/i.exec(fileName.split(/[?#]/)[0])?.[1]?.toLowerCase()
  return (ext && extensions.get(ext)) || (top === "text" ? "text" : "file")
}

type FileIconProps = Omit<IconProps, "icon"> & { fileName?: string; mimeType?: string }
function FileIcon({ fileName, mimeType, ...props }: FileIconProps) {
  const kind = fileKind(fileName, mimeType)
  return <Icon icon={fileTypes[kind][0]} data-file-kind={kind} aria-hidden="true" {...props} />
}

export { FileIcon, fileKind, type FileIconProps }
