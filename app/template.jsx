// Each new page fades in. Only opacity is animated, so fixed headers stay in place.
export default function Template({ children }) {
  return <div className="animate-page-in">{children}</div>
}
