useEffect(() => {
	const seed = async () => {
		const existing = await getAllBooks();
		if (existing.length > 0) return;

		const books: { book: Omit<Book, "id">; read_date?: string }[] = [
			{
				book: {
					type: "bible",
					title: "Holy Bible",
					author: "",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "magazine",
					title: "Faria Lima",
					author: "Valete",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2026-01-10",
			},
			{
				book: {
					type: "book",
					title: "Os Irmãos Karamázov",
					author: "Dostoievski",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2026-03-03",
			},
			{
				book: {
					type: "magazine",
					title: "Pagando Bem Que Mal Tem",
					author: "Valete",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2026-01-12",
			},
			{
				book: {
					type: "book",
					title: "Brasil Poderoso - Livro Amarelo - 4",
					author: "Missao",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2026-01-14",
			},
			{
				book: {
					type: "book",
					title: "Tratado da Terra do Brasil",
					author: "Pero de Magalhaes Gandavo",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2026-01-19",
			},
			{
				book: {
					type: "book",
					title: "Contos Pavorosos",
					author: "Gaston Leroux",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2026-01-17",
			},
			{
				book: {
					type: "book",
					title: "O Fantasma da Ópera",
					author: "Gaston Leroux",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2026-02-10",
			},
			{
				book: {
					type: "book",
					title: "Brasil Rico - Livro Amarelo - 5",
					author: "Missao",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "A Divina Comédia",
					author: "Dante Alighieri",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Os Miseráveis 1",
					author: "Victor Hugo",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Os Miseráveis 2",
					author: "Victor Hugo",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Dom Quixote",
					author: "Miguel de Cervantes",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "O Fausto",
					author: "Goethe",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "O Conde de Monte Cristo",
					author: "Alexandre Dumas",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Memórias da Segunda Guerra 1",
					author: "Churchill",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Memórias da Segunda Guerra 2",
					author: "Churchill",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Quincas Borba",
					author: "Machado de Assis",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "The Iliad",
					author: "Homer",
					status: "dropped",
					rating: 9,
					read_times: 1,
				},
			},
			{
				book: {
					type: "book",
					title: "The Odyssey",
					author: "Homer",
					status: "dropped",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Os Lusíadas",
					author: "Luís de Camões",
					status: "dropped",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "On the Road",
					author: "Jack Kerouac",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Anti Fragil",
					author: "Nassim Taleb",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "De 0 a 1",
					author: "Peter Thiel",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "O Homem e Seus Símbolos",
					author: "Jung",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Memórias Póstumas de Brás Cubas",
					author: "Machado de Assis",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Dom Casmurro",
					author: "Machado de Assis",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "The Myth of Sisyphus",
					author: "Albert Camus",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "A República",
					author: "Platão",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Anna Kariênina",
					author: "Liev Tolstói",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Gangsters",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Gentlemen",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "The Dharma Bums",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Dead Souls",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "The Metamorphosis",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Fenomenologia da Percepção",
					author: "",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "As almas que se quebram no chão",
					author: "Karleno Bocarro",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Aleksandr Dugin",
					author: "Aleksandr Dugin",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Oswald Spengler",
					author: "Oswald Spengler",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Tolkien",
					author: "Tolkien",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Agatha Christie",
					author: "Agatha Christie",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Para Onde Vamos - Livro Amarelo - 3",
					author: "Missao",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-04-08",
			},
			{
				book: {
					type: "book",
					title: "Névoa",
					author: "Miguel Unamuno",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-04-07",
			},
			{
				book: {
					type: "book",
					title: "Brasil País do Futuro",
					author: "Stefan Zweig",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-04-06",
			},
			{
				book: {
					type: "book",
					title: "A Carta de Pero Vaz de Caminha",
					author: "Pero Vaz de Caminha",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-04-05",
			},
			{
				book: {
					type: "book",
					title: "São Manuel Bueno, Mártir",
					author: "Miguel Unamuno",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-04-04",
			},
			{
				book: {
					type: "book",
					title: "Almas Mortas",
					author: "Nikolai Gogol",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2025-04-03",
			},
			{
				book: {
					type: "book",
					title: "O Inspetor Geral",
					author: "Nikolai Gogol",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-04-02",
			},
			{
				book: {
					type: "magazine",
					title: "Deus, Estado, Bolsa Família",
					author: "Valete",
					status: "read",
					rating: 4,
					read_times: 1,
				},
				read_date: "2025-04-01",
			},
			{
				book: {
					type: "book",
					title: "Amor de Salvação",
					author: "Camilo Castelo Branco",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2025-03-09",
			},
			{
				book: {
					type: "book",
					title: "Amor de Perdição",
					author: "Camilo Castelo Branco",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2025-03-08",
			},
			{
				book: {
					type: "book",
					title: "Doze Casamentos Felizes",
					author: "Camilo Castelo Branco",
					status: "read",
					rating: 4,
					read_times: 1,
				},
				read_date: "2025-03-07",
			},
			{
				book: {
					type: "book",
					title: "Saga de Njáll",
					author: "",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2025-03-06",
			},
			{
				book: {
					type: "book",
					title: "Ecos nas Paredes edição 2",
					author: "Valete",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-03-05",
			},
			{
				book: {
					type: "magazine",
					title: "Direita à Deriva",
					author: "Valete",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-03-04",
			},
			{
				book: {
					type: "book",
					title: "De Onde Viemos - Livro Amarelo - 2",
					author: "Missao",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-03-03",
			},
			{
				book: {
					type: "book",
					title: "Machado de Assis: Escravidão e Política",
					author: "Thomas Giulliano",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-03-02",
			},
			{
				book: {
					type: "book",
					title: "Saga de Gunnlaugr",
					author: "",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-03-01",
			},
			{
				book: {
					type: "book",
					title: "O Alienista",
					author: "Machado de Assis",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-02-17",
			},
			{
				book: {
					type: "book",
					title: "Onde Estamos - Livro Amarelo - 1",
					author: "Missao",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-02-16",
			},
			{
				book: {
					type: "book",
					title: "Os Borgias",
					author: "Alexandre Dumas",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-02-09",
			},
			{
				book: {
					type: "magazine",
					title: "O Novo Tango de Javier Milei",
					author: "Valete",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-02-08",
			},
			{
				book: {
					type: "book",
					title: "Castro",
					author: "António Ferreira",
					status: "read",
					rating: 4,
					read_times: 1,
				},
				read_date: "2025-02-07",
			},
			{
				book: {
					type: "book",
					title: "1984",
					author: "George Orwell",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-02-06",
			},
			{
				book: {
					type: "book",
					title: "Fazenda dos Animais",
					author: "George Orwell",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-02-05",
			},
			{
				book: {
					type: "book",
					title: "Noites Brancas",
					author: "Dostoievski",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2025-02-04",
			},
			{
				book: {
					type: "magazine",
					title: "O Novo Xadrez Mundial",
					author: "Valete",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-02-03",
			},
			{
				book: {
					type: "book",
					title: "Críton",
					author: "Platão",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-02-02",
			},
			{
				book: {
					type: "book",
					title: "Ditos e feitos memoráveis de Sócrates",
					author: "Xenofonte",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-02-01",
			},
			{
				book: {
					type: "book",
					title: "A Apologia de Sócrates",
					author: "Platão",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-01-16",
			},
			{
				book: {
					type: "book",
					title: "O Banquete",
					author: "Platão",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2025-01-09",
			},
			{
				book: {
					type: "book",
					title: "O Idiota",
					author: "Dostoievski",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2025-01-08",
			},
			{
				book: {
					type: "magazine",
					title: "A Direita Psicodélica",
					author: "Valete",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-01-07",
			},
			{
				book: {
					type: "book",
					title: "Cadernos do Subterrâneo",
					author: "Dostoievski",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2025-01-06",
			},
			{
				book: {
					type: "book",
					title: "Crime and Punishment",
					author: "Dostoievski",
					status: "read",
					rating: 10,
					read_times: 1,
				},
				read_date: "2025-01-05",
			},
			{
				book: {
					type: "book",
					title: "The Art of War",
					author: "Sun Tzu",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-01-04",
			},
			{
				book: {
					type: "book",
					title: "The Prince",
					author: "Machiavelli",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-01-03",
			},
			{
				book: {
					type: "book",
					title: "Alexandre & César",
					author: "Plutarco",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2025-01-02",
			},
			{
				book: {
					type: "book",
					title: "Ecos na Estrada edição 1",
					author: "Valete",
					status: "read",
					rating: 6,
					read_times: 1,
				},
				read_date: "2025-01-01",
			},
			{
				book: {
					type: "book",
					title: "Guerra e Paz 1",
					author: "Liev Tolstói",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Guerra e Paz 2",
					author: "Liev Tolstói",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Hamlet 2ª ed",
					author: "William Shakespeare",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Rei Amleth",
					author: "Saxo Grammaticus",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2026-01-17",
			},
			{
				book: {
					type: "book",
					title: "Orgulho e Preconceito",
					author: "Jane Austen",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2026-03-10",
			},
			{
				book: {
					type: "book",
					title: "Amor e Amizade",
					author: "Jane Austen",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2026-01-14",
			},
			{
				book: {
					type: "book",
					title: "The Sickness unto Death",
					author: "Soren Kierkegaard",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "magazine",
					title: "Admirável Mundo Artificial",
					author: "Valete",
					status: "read",
					rating: 8,
					read_times: 1,
				},
				read_date: "2026-03-29",
			},
			{
				book: {
					type: "magazine",
					title: "Antissemitismo na Geração Z_",
					author: "Valete",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "magazine",
					title: "China",
					author: "Valete",
					status: "reading",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Bronze age Mindset",
					author: "Bronze Age Pervert",
					status: "want-to-read",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "O Homem e a Tecnica",
					author: "Oswald Spengler",
					status: "on-hold",
					rating: 0,
					read_times: 0,
				},
			},
			{
				book: {
					type: "book",
					title: "Ilhéus",
					author: "Ievguêni Zamiátin",
					status: "read",
					rating: 7,
					read_times: 1,
				},
				read_date: "2026-03-17",
			},
			{
				book: {
					type: "book",
					title: "Nós",
					author: "Ievguêni Zamiátin",
					status: "read",
					rating: 9,
					read_times: 1,
				},
				read_date: "2026-03-30",
			},
			{
				book: {
					type: "book",
					title: "Os Sertões",
					author: "Euclides da Cunha",
					status: "reading",
					rating: 0,
					read_times: 0,
				},
			},
		];

		for (const { book, read_date } of books) {
			const created = await createBook(book);
			if (read_date) {
				await updateBook(created.id, { read_date });
			}
		}
	};

	seed();
}, []);

const fixReadDates = async () => {
	const updates: { id: number; read_date: string }[] = [
		{ id: 98, read_date: "2026-01-10" },
		{ id: 99, read_date: "2026-03-03" },
		{ id: 100, read_date: "2026-01-12" },
		{ id: 101, read_date: "2026-01-14" },
		{ id: 102, read_date: "2026-01-19" },
		{ id: 103, read_date: "2026-01-17" },
		{ id: 104, read_date: "2026-02-10" },
		{ id: 138, read_date: "2025-04-08" },
		{ id: 139, read_date: "2025-04-07" },
		{ id: 140, read_date: "2025-04-06" },
		{ id: 141, read_date: "2025-04-05" },
		{ id: 142, read_date: "2025-04-04" },
		{ id: 143, read_date: "2025-04-03" },
		{ id: 144, read_date: "2025-04-02" },
		{ id: 145, read_date: "2025-04-01" },
		{ id: 146, read_date: "2025-03-09" },
		{ id: 147, read_date: "2025-03-08" },
		{ id: 148, read_date: "2025-03-07" },
		{ id: 149, read_date: "2025-03-06" },
		{ id: 150, read_date: "2025-03-05" },
		{ id: 151, read_date: "2025-03-04" },
		{ id: 152, read_date: "2025-03-03" },
		{ id: 153, read_date: "2025-03-02" },
		{ id: 154, read_date: "2025-03-01" },
		{ id: 155, read_date: "2025-02-17" },
		{ id: 156, read_date: "2025-02-16" },
		{ id: 157, read_date: "2025-02-09" },
		{ id: 158, read_date: "2025-02-08" },
		{ id: 159, read_date: "2025-02-07" },
		{ id: 160, read_date: "2025-02-06" },
		{ id: 161, read_date: "2025-02-05" },
		{ id: 162, read_date: "2025-02-04" },
		{ id: 163, read_date: "2025-02-03" },
		{ id: 164, read_date: "2025-02-02" },
		{ id: 165, read_date: "2025-02-01" },
		{ id: 166, read_date: "2025-01-16" },
		{ id: 167, read_date: "2025-01-09" },
		{ id: 168, read_date: "2025-01-08" },
		{ id: 169, read_date: "2025-01-07" },
		{ id: 170, read_date: "2025-01-06" },
		{ id: 171, read_date: "2025-01-05" },
		{ id: 172, read_date: "2025-01-04" },
		{ id: 173, read_date: "2025-01-03" },
		{ id: 174, read_date: "2025-01-02" },
		{ id: 175, read_date: "2025-01-01" },
		{ id: 179, read_date: "2026-01-17" },
		{ id: 180, read_date: "2026-03-10" },
		{ id: 181, read_date: "2026-01-14" },
		{ id: 183, read_date: "2026-03-29" },
		{ id: 188, read_date: "2026-03-17" },
		{ id: 189, read_date: "2026-03-30" },
	];

	for (const { id, read_date } of updates) {
		await updateBook(id, { read_date });
	}

	console.log("read_dates fixed!");
};

if (updates.read_date !== undefined) {
	fields.push(`read_date = $${idx++}`);
	values.push(updates.read_date);
}

useEffect(() => {
	async function init() {
		await fixReadDates();
		const books = await getAllBooks();
		const sortedBooks = sortBooks(books);
		setBooks(sortedBooks);
	}

	init();
}, []);
