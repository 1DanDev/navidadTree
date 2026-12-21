import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import TreePage from './pages/TreePage'
import Creator from './pages/Creator'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/t/:slug" element={<TreePage />} />
        <Route path="/creador" element={<Creator />} />
        <Route path="/:slug" element={<TreePage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
