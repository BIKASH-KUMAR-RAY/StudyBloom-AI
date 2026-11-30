import ReactMarkdown from 'react-markdown';

export function AssistantMessage({ content }: { content: string }) {
  return (
    <div className="assistant-markdown">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}
