import { useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CopyButton from "./CopyButton.jsx";

// 코드 블록. 오른쪽 위에 복사 버튼이 붙는다.
function CodeBlock({ node, ...props }) {
  const ref = useRef(null);
  return (
    <div className="markdown-code">
      <pre ref={ref} {...props} />
      <CopyButton
        label="코드 복사"
        getText={() => ref.current.innerText}
        className="absolute top-1.5 right-1.5 bg-base/70"
      />
    </div>
  );
}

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
          pre: CodeBlock,
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
