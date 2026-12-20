const BMC = import.meta.env.VITE_BMC_URL as string | undefined

export function Footer() {
  return (
    <footer className="foot">
      {BMC && <a className="bmc" href={BMC} target="_blank" rel="noopener noreferrer">☕ Invítame un café</a>}
      <span>Hecho con cariño · TreePass</span>
    </footer>
  )
}
