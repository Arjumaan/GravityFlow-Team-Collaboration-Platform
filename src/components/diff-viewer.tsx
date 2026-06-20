"use client"

import ReactDiffViewer from "react-diff-viewer-continued"
import { useTheme } from "next-themes"

interface DiffViewerProps {
  oldCode: string
  newCode: string
  splitView?: boolean
}

export function DiffViewer({ oldCode, newCode, splitView = true }: DiffViewerProps) {
  const { resolvedTheme } = useTheme()

  return (
    <div className="border rounded-md overflow-hidden text-sm">
      <ReactDiffViewer
        oldValue={oldCode}
        newValue={newCode}
        splitView={splitView}
        useDarkTheme={resolvedTheme === "dark"}
        styles={{
          variables: {
            dark: {
              diffViewerBackground: "var(--background)",
              diffViewerColor: "var(--foreground)",
              addedBackground: "rgba(34, 197, 94, 0.1)",
              addedColor: "#a7f3d0",
              removedBackground: "rgba(239, 68, 68, 0.1)",
              removedColor: "#fecaca",
              wordAddedBackground: "rgba(34, 197, 94, 0.2)",
              wordRemovedBackground: "rgba(239, 68, 68, 0.2)",
              addedGutterBackground: "rgba(34, 197, 94, 0.05)",
              removedGutterBackground: "rgba(239, 68, 68, 0.05)",
              gutterBackground: "hsl(var(--muted))",
              gutterBackgroundDark: "hsl(var(--muted))",
              highlightBackground: "rgba(255, 255, 255, 0.05)",
              highlightGutterBackground: "rgba(255, 255, 255, 0.05)",
              codeFoldGutterBackground: "rgba(255, 255, 255, 0.05)",
              codeFoldBackground: "rgba(255, 255, 255, 0.05)",
              emptyLineBackground: "var(--background)",
              gutterColor: "var(--muted-foreground)",
              addedGutterColor: "#a7f3d0",
              removedGutterColor: "#fecaca",
              codeFoldContentColor: "var(--muted-foreground)",
              diffViewerTitleBackground: "var(--background)",
              diffViewerTitleColor: "var(--foreground)",
              diffViewerTitleBorderColor: "var(--border)",
            },
          },
        }}
      />
    </div>
  )
}
