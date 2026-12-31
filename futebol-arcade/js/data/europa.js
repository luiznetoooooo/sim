/* Premier League e La Liga: clubes, cidades e estádios reais; jogadores e técnicos FICTÍCIOS. Sem divisão de baixo, ninguém é rebaixado.
 * [nome, sigla, cidade, estádio, capacidade, força, cor 1, cor 2, desenho] */
window.EUROPA = {
  ING: [
    ['Liverpool', 'LIV', 'Liverpool', 'Anfield', 61000, 95, '#c8102e', '#ffffff', 'solid'], ['Manchester City', 'MCI', 'Manchester', 'Etihad', 53000, 96, '#6cabdd', '#ffffff', 'solid'],
    ['Arsenal', 'ARS', 'Londres', 'Emirates', 60000, 95, '#ef0107', '#ffffff', 'solid'], ['Chelsea', 'CHE', 'Londres', 'Stamford Bridge', 40000, 91, '#034694', '#ffffff', 'solid'],
    ['Manchester United', 'MUN', 'Manchester', 'Old Trafford', 74000, 90, '#da291c', '#111111', 'solid'], ['Tottenham', 'TOT', 'Londres', 'Tottenham Hotspur', 62000, 87, '#ffffff', '#132257', 'solid'],
    ['Newcastle', 'NEW', 'Newcastle', "St James' Park", 52000, 87, '#ffffff', '#241f20', 'stripes'], ['Aston Villa', 'AVL', 'Birmingham', 'Villa Park', 42000, 86, '#670e36', '#95bfe5', 'solid'],
    ['Brighton', 'BHA', 'Brighton', 'Amex', 31000, 81, '#0057b8', '#ffffff', 'stripes'], ['Nottingham Forest', 'NFO', 'Nottingham', 'City Ground', 30000, 79, '#dd0000', '#ffffff', 'solid'],
    ['Crystal Palace', 'CRY', 'Londres', 'Selhurst Park', 25000, 80, '#1b458f', '#c4122e', 'stripes'], ['Bournemouth', 'BOU', 'Bournemouth', 'Vitality', 11000, 78, '#da291c', '#111111', 'stripes'],
    ['Fulham', 'FUL', 'Londres', 'Craven Cottage', 29000, 77, '#ffffff', '#111111', 'solid'], ['Brentford', 'BRE', 'Londres', 'Gtech', 17000, 76, '#e30613', '#ffffff', 'stripes'],
    ['Everton', 'EVE', 'Liverpool', 'Hill Dickinson', 52000, 77, '#003399', '#ffffff', 'solid'], ['West Ham', 'WHU', 'Londres', 'London Stadium', 62000, 75, '#7a263a', '#1bb1e7', 'solid'],
    ['Wolverhampton', 'WOL', 'Wolverhampton', 'Molineux', 31000, 71, '#fdb913', '#231f20', 'solid'], ['Leeds United', 'LEE', 'Leeds', 'Elland Road', 37000, 71, '#ffffff', '#1d428a', 'solid'],
    ['Sunderland', 'SUN', 'Sunderland', 'Stadium of Light', 48000, 71, '#eb172b', '#ffffff', 'stripes'], ['Burnley', 'BUR', 'Burnley', 'Turf Moor', 21000, 67, '#6c1d45', '#99d6ea', 'solid']],
  ESP: [
    ['Real Madrid', 'RMA', 'Madri', 'Santiago Bernabéu', 83000, 97, '#ffffff', '#3b2f7f', 'solid'], ['Barcelona', 'BAR', 'Barcelona', 'Camp Nou', 99000, 96, '#a50044', '#004d98', 'stripes'],
    ['Atlético de Madrid', 'ATM', 'Madri', 'Metropolitano', 70000, 90, '#cb3524', '#ffffff', 'stripes'], ['Athletic Club', 'ATH', 'Bilbao', 'San Mamés', 53000, 83, '#ee2523', '#ffffff', 'stripes'],
    ['Villarreal', 'VIL', 'Villarreal', 'La Cerámica', 23000, 82, '#ffe667', '#005187', 'solid'], ['Real Betis', 'BET', 'Sevilha', 'Benito Villamarín', 60000, 81, '#00954c', '#ffffff', 'stripes'],
    ['Real Sociedad', 'RSO', 'San Sebastián', 'Anoeta', 39000, 79, '#0067b1', '#ffffff', 'stripes'], ['Sevilla', 'SEV', 'Sevilha', 'Sánchez-Pizjuán', 43000, 76, '#ffffff', '#d81920', 'solid'],
    ['Valencia', 'VAL', 'Valência', 'Mestalla', 49000, 75, '#ffffff', '#111111', 'solid'], ['Celta', 'CEL', 'Vigo', 'Balaídos', 25000, 75, '#8ac3ee', '#ffffff', 'solid'],
    ['Girona', 'GIR', 'Girona', 'Montilivi', 14000, 74, '#cd2534', '#ffffff', 'stripes'], ['Osasuna', 'OSA', 'Pamplona', 'El Sadar', 23000, 73, '#d91a21', '#0a346f', 'solid'],
    ['Rayo Vallecano', 'RAY', 'Madri', 'Vallecas', 14000, 73, '#ffffff', '#e53027', 'sash'], ['Mallorca', 'MLL', 'Palma', 'Son Moix', 23000, 72, '#e20613', '#111111', 'solid'],
    ['Getafe', 'GET', 'Getafe', 'Coliseum', 17000, 71, '#005999', '#ffffff', 'solid'], ['Espanyol', 'ESY', 'Barcelona', 'Cornellà-El Prat', 40000, 71, '#007fc8', '#ffffff', 'stripes'],
    ['Alavés', 'ALA', 'Vitoria', 'Mendizorroza', 19000, 69, '#0761af', '#ffffff', 'stripes'], ['Levante', 'LEV', 'Valência', 'Ciutat de València', 26000, 67, '#b4053f', '#005ca5', 'stripes'],
    ['Elche', 'ELC', 'Elche', 'Martínez Valero', 31000, 66, '#ffffff', '#05642c', 'hoops'], ['Real Oviedo', 'OVI', 'Oviedo', 'Carlos Tartiere', 30000, 65, '#0046a8', '#ffffff', 'solid']]
};
/* seleções da América do Sul: [código, nome, sigla, cidade, estádio, capacidade, nível do time, cor 1, cor 2, desenho] */
window.SELECOES = [
  ['bra', 'Brasil', 'BRA', 'Rio de Janeiro', 'Maracanã', 78000, 84, '#ffdf00', '#1b9b4a', 'solid'], ['arg', 'Argentina', 'ARG', 'Buenos Aires', 'Monumental', 84000, 84, '#8ecbf0', '#ffffff', 'stripes'],
  ['uru', 'Uruguai', 'URU', 'Montevidéu', 'Centenario', 60000, 80, '#7cc3ea', '#111111', 'solid'], ['col', 'Colômbia', 'COL', 'Barranquilla', 'Metropolitano', 46000, 80, '#ffd400', '#0b2a6b', 'solid'],
  ['ecu', 'Equador', 'ECU', 'Quito', 'Rodrigo Paz Delgado', 41000, 79, '#ffdd00', '#123a8c', 'solid'], ['par', 'Paraguai', 'PAR', 'Assunção', 'Defensores del Chaco', 42000, 77, '#d52b1e', '#ffffff', 'stripes'],
  ['chi', 'Chile', 'CHI', 'Santiago', 'Nacional', 48000, 75, '#d52b1e', '#0039a6', 'solid'], ['per', 'Peru', 'PER', 'Lima', 'Nacional', 43000, 74, '#ffffff', '#d91023', 'sash'],
  ['ven', 'Venezuela', 'VEN', 'Maturín', 'Monumental', 51000, 74, '#7b1733', '#ffffff', 'solid'], ['bol', 'Bolívia', 'BOL', 'El Alto', 'Municipal', 25000, 70, '#007934', '#ffffff', 'solid']];
