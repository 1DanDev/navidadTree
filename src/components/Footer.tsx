const BMC = import.meta.env.VITE_BMC_URL as string | undefined

export function Footer() {
  return (
    <footer className="foot">
      <span>Danidad · by Richi</span>
      {BMC && <><span aria-hidden="true">·</span><a className="bmc" href={BMC} target="_blank" rel="noopener noreferrer">☕ Invítame un café</a></>}
    </footer>
  )
}
