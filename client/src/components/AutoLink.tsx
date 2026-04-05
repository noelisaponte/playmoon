import { Link } from "react-router-dom";

interface AutoLinkProps {
  text: string;
}
const linkRegex =
  /(\/(?:game|profile|dm)\/[^\s]+|(?:https?:\/\/)?(?:(?:[a-z0-9]?(?:[a-z0-9-]{1,61}[a-z0-9])?[.][^.|\s])+[a-z.]*[a-z]+|(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(?:[.](?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3})(?::\d{1,5})*[a-z0-9.,_/~#&=;%+?\-()]*)/gi;
const externalUrlRegex =
  /^(?:https?:\/\/)?(?:(?:[a-z0-9]?(?:[a-z0-9-]{1,61}[a-z0-9])?[.][^.|\s])+[a-z.]*[a-z]+|(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(?:[.](?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3})(?::\d{1,5})*[a-z0-9.,_/~#&=;%+?\-()]*/gi;
export default function AutoLink({ text }: AutoLinkProps) {
  const parts = text.split(linkRegex);

  return (
    <div>
      {parts.map((part, index) => {
        if (part.match(/^\/(?:game|profile|dm)\//)) {
          return (
            <Link key={index} to={part} className="dm-link">
              {part}
            </Link>
          );
        }
        const urlMatch = part.match(externalUrlRegex);
        if (urlMatch) {
          const url = urlMatch[0];
          return (
            <a
              key={index}
              href={url.startsWith("http") ? url : `http://${url}`}
              target="_blank"
              rel="noopener noreferrer"
              className="dm-link"
            >
              {url}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </div>
  );
}
