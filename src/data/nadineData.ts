export interface NadineProject {
  id: string;
  index: string;
  title: string;
  category: string;
  chipLabel: string;
  subtitle: string;
  cardBg: string;
  description: string;
  longDescription: string;
  tags: string[];
  year: string;
  visualType: 'linkapp' | 'routineflow' | 'lumiquest' | 'y2kos' | 'voxelworld' | 'pacman';
  accentColor: string;
  liveUrl: string;
  repoUrl: string;
}

export const NADINE_PROFILE = {
  name: 'Nadine Rojas',
  alias: 'NR',
  studios: 'Fundadora de NixAi & Arx Studio',
  microLabel: 'NIXAI // ARX STUDIO',
  role: 'Desarrolladora Web & Creadora de Experiencias 3D',
  bio: 'Desarrollo productos digitales, aplicaciones web y mundos interactivos en 3D combinando ingeniería frontend, diseño visual pulido e inteligencia artificial.',
  email: 'leia.nixai@gmail.com',
  github: 'https://github.com/nadine-rojas',
  linktree: 'https://linktr.ee/Nadine_Rojas2026',
  year: '2026',
};

export const TECH_STACK = [
  'React',
  'TypeScript',
  'Three.js',
  'Tailwind CSS',
  'Supabase',
  'Web Audio API',
  'IA Generativa',
];

export const NADINE_PROJECTS: NadineProject[] = [
  {
    id: 'linkapp',
    index: '01',
    title: 'LinkApp',
    category: 'Web App / E-commerce',
    chipLabel: 'WEB APP',
    subtitle: 'CATÁLOGO & TIENDA',
    cardBg: '#12161D',
    description:
      'Plataforma de enlaces, catálogos interactivos y tienda online con carrito de compras, exportación a PDF y panel de estadísticas.',
    longDescription:
      'Arquitectura completa para emprendedores y marcas digitales: constructor de catálogos en vivo, gestión de inventario, carrito de compras fluido, generación de catálogos descargables en PDF y métricas de conversión en tiempo real.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'PDF Engine'],
    year: '2026',
    visualType: 'linkapp',
    accentColor: '#00F0FF',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
  {
    id: 'routineflow',
    index: '02',
    title: 'RoutineFlow',
    category: 'Productividad / UI',
    chipLabel: 'PRODUCTIVIDAD',
    subtitle: 'HÁBITOS & RUTINAS',
    cardBg: '#172226',
    description:
      'Aplicación web y móvil de gestión de hábitos, rutinas diarias, horarios personalizados y bienestar emocional.',
    longDescription:
      'Conocida también como RoutineDay, integra seguimiento diario de hábitos, bloques horarios adaptativos, registro de estado emocional y visualización clara del progreso sin fricción visual.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
    year: '2025',
    visualType: 'routineflow',
    accentColor: '#67E8F9',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
  {
    id: 'lumiquest',
    index: '03',
    title: 'LumiQuest',
    category: 'EdTech / Gamificación',
    chipLabel: 'EDTECH',
    subtitle: 'ACADEMIA 3–18 AÑOS',
    cardBg: '#1A1426',
    description:
      'Academia interactiva gamificada en español para chicos y jóvenes de 3 a 18 años con cursos, biblioteca narrada, piano virtual y juegos multijugador.',
    longDescription:
      'Ecosistema educativo diseñado en español con rutas por edad, biblioteca interactiva con narración, sintetizador/piano virtual en el navegador y minijuegos multijugador que refuerzan el aprendizaje.',
    tags: ['React', 'TypeScript', 'Web Audio API', 'IA Generativa'],
    year: '2026',
    visualType: 'lumiquest',
    accentColor: '#A78BFA',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
  {
    id: 'voxelworld-3d',
    index: '04',
    title: 'VoxelWorld 3D',
    category: '3D / Three.js',
    chipLabel: 'THREE.JS',
    subtitle: 'SANDBOX VOXEL 3D',
    cardBg: '#0F1A1C',
    description:
      'Juego sandbox voxel 3D en primera persona en Three.js con controles Pointer Lock, ciclo día/noche, aldea e interfaz Dark Glassmorphism.',
    longDescription:
      'Motor sandbox en primera persona construido con Three.js e InstancedMesh para terrenos voxel fluidos, iluminación dinámica con ciclo completo día/noche, aldea explorable e interfaz Dark Glassmorphism.',
    tags: ['Three.js', 'TypeScript', 'WebGL', 'Pointer Lock'],
    year: '2026',
    visualType: 'voxelworld',
    accentColor: '#27E0FF',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
  {
    id: 'pacman-3d',
    index: '05',
    title: 'Pac-Man 3D Arcade',
    category: '3D / Game Dev',
    chipLabel: 'GAME DEV',
    subtitle: '3D + IA + SUPABASE',
    cardBg: '#14121C',
    description:
      'Clásico Pac-Man reimaginado en 3D con Three.js, IA auténtica de los 4 fantasmas, audio procedural Web Audio API y ranking global con Supabase.',
    longDescription:
      'Reinvención tridimensional fiel al arcade original: comportamientos diferenciados de Blinky, Pinky, Inky y Clyde, efectos sonoros sintetizados en tiempo real con Web Audio API y tabla de puntuaciones global conectada a Supabase.',
    tags: ['Three.js', 'TypeScript', 'Web Audio API', 'Supabase'],
    year: '2025',
    visualType: 'pacman',
    accentColor: '#FF2BD6',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
  {
    id: 'y2k-os',
    index: '06',
    title: 'Y2K-OS',
    category: 'Creative Dev / UI',
    chipLabel: 'CREATIVE DEV',
    subtitle: 'DESKTOP OS EN WEB',
    cardBg: '#1C2128',
    description:
      'Sistema operativo de escritorio retro-futurista que corre en el navegador con apps modulares y estética Y2K.',
    longDescription:
      'Entorno de ventanas arrastrables inspirado en el hardware cromado y vidrio translúcido de principios de los 2000, con aplicaciones modulares, gestor de archivos virtual y audio táctil.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
    year: '2025',
    visualType: 'y2kos',
    accentColor: '#00F2FF',
    liveUrl: 'https://linktr.ee/Nadine_Rojas2026',
    repoUrl: 'https://github.com/nadine-rojas',
  },
];
