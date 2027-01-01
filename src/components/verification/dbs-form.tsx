"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { FilePicker, fileProblem } from "@/components/profile/file-picker";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { ukToday } from "@/lib/availability";
import { dbsRules } from "@/lib/files/rules";
import { dbsSchema, type DbsInput } from "@/lib/profile/schema";
import { uploadDbs } from "@/lib/profile/upload";

const { maxFiles } = dbsRules;

export function DbsForm({ listHref }: { listHref: string }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  /** How much has been sent. Null when nothing is being saved. */
  const [percent, setPercent] = useState<number | null>(null);
  const isBusy = percent !== null;
  const { register, handleSubmit, formState } = useForm<DbsInput>({
    resolver: zodResolver(dbsSchema),
    mode: "onTouched",
    defaultValues: { number: "", issuedOn: "" },
  });

  function pick(...picked: File[]) {
    const wrong = picked
      .map((file) => fileProblem(file, "file", dbsRules))
      .find(Boolean);
    if (wrong) return setProblem(wrong);
    if (files.length + picked.length > maxFiles) {
      return setProblem(`Please choose up to ${maxFiles} files.`);
    }
    setProblem(null);
    setFiles([...files, ...picked]);
  }

  const save = handleSubmit(async (values) => {
    if (files.length === 0) {
      return setProblem("Please choose your certificate.");
    }
    setProblem(null);
    setPercent(0);
    const failure = await uploadDbs(values, files, setPercent);
    if (failure) {
      setProblem(failure);
      setPercent(null);
    } else {
      router.push(listHref);
      // So the list does not show what it looked like before.
      router.refresh();
    }
  });

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isBusy) void save();
      }}
    >
      <div className="grid items-start gap-6 md:grid-cols-2">
        <StepTextField
          id="number"
          label="DBS number"
          placeholder="12 digits"
          inputMode="numeric"
          maxLength={12}
          autoComplete="off"
          error={formState.errors.number?.message}
          {...register("number")}
        />
        <StepTextField
          id="issuedOn"
          label="Issue date"
          type="date"
          max={ukToday()}
          error={formState.errors.issuedOn?.message}
          {...register("issuedOn")}
        />
      </div>
      <FilePicker
        id="files"
        multiple
        rules={dbsRules}
        disabled={isBusy}
        title={
          files.length > 0
            ? "Add another page"
            : "Drag and drop your files here, or click to choose them"
        }
        describedBy={problem ? "files-hint dbs-problem" : "files-hint"}
        onPick={pick}
      />
      <p id="files-hint" className="text-sm text-brand-slate">
        One PDF, or a picture of each page. Up to {maxFiles} files. Every page
        must be clear and easy to read.
      </p>
      {files.length > 0 ? (
        <ul aria-label="Your files" className="divide-y rounded-xl border">
          {files.map((file, index) => (
            <li key={index} className="flex items-center gap-3 p-3 text-sm">
              <FileText
                className="size-5 shrink-0 text-brand-teal-dark"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 wrap-anywhere">{file.name}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={isBusy}
                aria-label={`Remove file ${index + 1}`}
                onClick={() => setFiles(files.filter((each) => each !== file))}
              >
                <Trash2 aria-hidden="true" />
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {problem ? (
        <div id="dbs-problem">
          <FormMessage kind="error">{problem}</FormMessage>
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={isBusy} className="min-w-44">
          {percent === null
            ? "Upload"
            : percent < 100
              ? `Uploading ${percent}%`
              : "Checking…"}
        </Button>
      </div>
    </form>
  );
}
