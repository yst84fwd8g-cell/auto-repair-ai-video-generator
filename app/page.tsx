"use client";

import { FormEvent, ReactNode, useMemo, useRef, useState } from "react";

type VideoStyle = "专业讲解" | "汽修老板" | "强情绪" | "避坑提醒";

const styles: VideoStyle[] = ["专业讲解", "汽修老板", "强情绪", "避坑提醒"];

type GenerateResponse = {
  script?: string;
  error?: string;
};

export default function Home() {
  const [carModel, setCarModel] = useState("");
  const [symptom, setSymptom] = useState("");
  const [faultCode, setFaultCode] = useState("");
  const [videoStyle, setVideoStyle] = useState<VideoStyle>("专业讲解");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copyText, setCopyText] = useState("复制");
  const requestId = useRef(0);
  const copyTimer = useRef<number | null>(null);

  const canGenerate = useMemo(() => {
    return Boolean(carModel.trim() && symptom.trim());
  }, [carModel, symptom]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canGenerate || isLoading) {
      return;
    }

    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;
    setIsLoading(true);
    setResult("");
    setError("");
    setCopyText("复制");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          carModel: carModel.trim(),
          symptom: symptom.trim(),
          faultCode: faultCode.trim(),
          style: videoStyle,
        }),
      });

      const data = (await response.json()) as GenerateResponse;

      if (requestId.current !== currentRequestId) {
        return;
      }

      if (!response.ok || !data.script) {
        setError(data.error || "生成失败，请稍后重试。");
        return;
      }

      setResult(data.script);
    } catch {
      if (requestId.current === currentRequestId) {
        setError("请求失败，请检查网络连接后重试。");
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setIsLoading(false);
      }
    }
  }

  async function handleCopy() {
    if (!result) {
      return;
    }

    try {
      await navigator.clipboard.writeText(result);
    } catch {
      copyWithFallback(result);
    }

    if (copyTimer.current) {
      window.clearTimeout(copyTimer.current);
    }

    setCopyText("已复制");
    copyTimer.current = window.setTimeout(() => {
      setCopyText("复制");
      copyTimer.current = null;
    }, 1400);
  }

  function handleClear() {
    if (copyTimer.current) {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }

    requestId.current += 1;
    setCarModel("");
    setSymptom("");
    setFaultCode("");
    setVideoStyle("专业讲解");
    setResult("");
    setError("");
    setIsLoading(false);
    setCopyText("复制");
  }

  return (
    <main className="min-h-screen overflow-hidden px-4 py-6 text-ink sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div className="mx-auto max-w-3xl pt-8 text-center sm:pt-14">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-steel">
            Auto Repair AI
          </p>
          <h1 className="text-4xl font-semibold tracking-normal text-ink sm:text-6xl">
            AI汽修短视频生成器
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-steel sm:text-xl">
            为汽修门店生成更像真人口播的短视频文案。简洁输入，直接出稿。
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-[0_24px_80px_rgba(20,23,31,0.08)] backdrop-blur-xl sm:p-7"
          >
            <div className="space-y-5">
              <Field label="车型" htmlFor="carModel">
                <input
                  id="carModel"
                  value={carModel}
                  onChange={(event) => setCarModel(event.target.value)}
                  placeholder="例如：宝马 3系 2020款"
                  className="h-14 w-full rounded-2xl border border-transparent bg-[#f5f5f7] px-5 text-base text-ink outline-none transition placeholder:text-steel/55 focus:border-ink/10 focus:bg-white focus:ring-4 focus:ring-ink/5"
                />
              </Field>

              <Field label="故障现象" htmlFor="symptom">
                <input
                  id="symptom"
                  value={symptom}
                  onChange={(event) => setSymptom(event.target.value)}
                  placeholder="例如：冷车启动抖动、加速无力"
                  className="h-14 w-full rounded-2xl border border-transparent bg-[#f5f5f7] px-5 text-base text-ink outline-none transition placeholder:text-steel/55 focus:border-ink/10 focus:bg-white focus:ring-4 focus:ring-ink/5"
                />
              </Field>

              <Field label="故障码" htmlFor="faultCode">
                <input
                  id="faultCode"
                  value={faultCode}
                  onChange={(event) => setFaultCode(event.target.value)}
                  placeholder="例如：P0301、P0171"
                  className="h-14 w-full rounded-2xl border border-transparent bg-[#f5f5f7] px-5 text-base text-ink outline-none transition placeholder:text-steel/55 focus:border-ink/10 focus:bg-white focus:ring-4 focus:ring-ink/5"
                />
              </Field>

              <Field label="视频风格" htmlFor="videoStyle">
                <select
                  id="videoStyle"
                  value={videoStyle}
                  onChange={(event) => setVideoStyle(event.target.value as VideoStyle)}
                  className="h-14 w-full rounded-2xl border border-transparent bg-[#f5f5f7] px-5 text-base text-ink outline-none transition focus:border-ink/10 focus:bg-white focus:ring-4 focus:ring-ink/5"
                >
                  {styles.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
              <button
                type="submit"
                disabled={!canGenerate || isLoading}
                className="h-14 w-full rounded-2xl bg-ink px-6 text-base font-semibold text-white shadow-[0_12px_30px_rgba(20,23,31,0.18)] transition hover:-translate-y-0.5 hover:bg-black disabled:cursor-not-allowed disabled:translate-y-0 disabled:bg-steel/35 disabled:shadow-none"
              >
                {isLoading ? "生成中..." : "生成文案"}
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="h-14 rounded-2xl border border-transparent bg-[#f5f5f7] px-6 text-base font-semibold text-ink transition hover:bg-[#eceef2]"
              >
                清空
              </button>
            </div>
          </form>

          <section className="rounded-[28px] border border-white/10 bg-[linear-gradient(145deg,#1d1f27,#0b0c10)] p-5 text-white shadow-[0_30px_90px_rgba(20,23,31,0.22)] sm:p-7">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-normal">生成结果</h2>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/70">
                  {videoStyle}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!result}
                className="h-10 rounded-full border border-white/15 px-5 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10 disabled:cursor-not-allowed disabled:text-white/35"
              >
                {copyText}
              </button>
            </div>

            <div className="min-h-[420px] rounded-[22px] border border-white/10 bg-white/[0.055] p-5 shadow-inner shadow-black/10">
              {isLoading ? (
                <div className="flex min-h-[380px] items-center justify-center text-center text-sm leading-6 text-white/55">
                  正在生成适合门店发布的短视频文案...
                </div>
              ) : error ? (
                <div className="flex min-h-[380px] items-center justify-center text-center text-sm leading-6 text-white/65">
                  {error}
                </div>
              ) : result ? (
                <MarkdownContent content={result} />
              ) : (
                <div className="flex min-h-[380px] items-center justify-center text-center text-sm leading-6 text-white/50">
                  填写车型和故障现象后，点击生成文案，这里会显示完整短视频脚本。
                </div>
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="space-y-4 text-sm leading-7 text-white/90 sm:text-base">
      {content.split("\n\n").map((block, index) => (
        <MarkdownBlock key={`${block}-${index}`} block={block} />
      ))}
    </div>
  );
}

function MarkdownBlock({ block }: { block: string }) {
  if (block.startsWith("## ")) {
    return (
      <h3 className="border-b border-white/10 pb-2 text-base font-semibold text-white">
        {block.replace("## ", "")}
      </h3>
    );
  }

  if (block.startsWith("- ")) {
    return (
      <ul className="space-y-2 pl-4">
        {block.split("\n").map((item) => (
          <li key={item} className="list-disc marker:text-accent">
            {renderInlineMarkdown(item.replace("- ", ""))}
          </li>
        ))}
      </ul>
    );
  }

  return <p>{renderInlineMarkdown(block)}</p>;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${part}-${index}`} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return part;
  });
}

function copyWithFallback(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="mb-2.5 block text-sm font-semibold text-ink/85">{label}</span>
      {children}
    </label>
  );
}
