import { useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import DirectUploadPanel from "./DirectUploadPanel.jsx";
import DownloadPanel from "./DownloadPanel.jsx";
import PresignedUploadPanel from "./PresignedUploadPanel.jsx";
import PresignedDownloadPanel from "./PresignedDownloadPanel.jsx";
import MultipartUploadPanel from "./MultipartUploadPanel.jsx";

export default function FilesPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return <FilesWorkspace key={accountId} />;
}

function FilesWorkspace() {
  const report = useOutletContext();
  const [tab, setTab] = useState("direct");
  const [uploading, setUploading] = useState(false);
  const [downloadId, setDownloadId] = useState("");
  const downloadInput = useRef(null);

  function fillDownloadId(id) {
    setDownloadId(id);
    downloadInput.current?.focus();
  }
  const panelProps = { report, fillDownloadId, onBusyChange: setUploading };
  const downloadProps = {
    id: downloadId,
    onChange: setDownloadId,
    inputRef: downloadInput,
    report,
  };

  return (
    <>
      <PageHeading
        title="Files"
        description="Upload files and download by ID."
      />
      <Card>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (!uploading) setTab(value);
          }}
        >
          <TabsList
            variant="line"
            aria-label="Upload method"
            className="mx-4 h-auto max-w-[calc(100%-2rem)] flex-wrap justify-start"
          >
            <TabsTrigger value="direct" disabled={uploading}>
              Direct Upload
            </TabsTrigger>
            <TabsTrigger value="presigned" disabled={uploading}>
              Presigned URL
            </TabsTrigger>
            <TabsTrigger value="multipart" disabled={uploading}>
              Multipart Upload
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="direct"
            forceMount
            hidden={tab !== "direct"}
            className="p-4 pb-0"
          >
            <DirectUploadPanel {...panelProps} />
          </TabsContent>
          <TabsContent
            value="presigned"
            forceMount
            hidden={tab !== "presigned"}
            className="p-4 pb-0"
          >
            <PresignedUploadPanel {...panelProps} />
          </TabsContent>
          <TabsContent
            value="multipart"
            forceMount
            hidden={tab !== "multipart"}
            className="p-4 pb-0"
          >
            <MultipartUploadPanel {...panelProps} />
          </TabsContent>
        </Tabs>
      </Card>
      {tab === "direct" ? (
        <DownloadPanel {...downloadProps} />
      ) : (
        <PresignedDownloadPanel key={tab} {...downloadProps} />
      )}
    </>
  );
}
