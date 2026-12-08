import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// AI 답변의 마크다운(표, 코드, 목록)을 그린다. 모양은 styles.css의 .markdown에 있다.
export default function Markdown({ children }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 넓은 표는 화면을 밀어내지 않고 표 안에서만 옆으로 스크롤된다.
          table: ({ node, ...props }) => (
            <div className="markdown-table">
              <table {...props} />
            </div>
          ),
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
