// Zelo portátil: carcaça imprimível (conceito, v0.1)
// Abra no OpenSCAD (gratuito), escolha a peça em PECA e exporte STL (F6 e depois F7).
// Medidas em mm. Confira as peças reais com paquímetro antes de imprimir: módulos variam.
// Impressão sugerida: PETG ou PLA, camada 0,2 mm, 3 paredes, 15 % de preenchimento.
// O aro do olho fica melhor em filamento translúcido (difusor da luz âmbar).

PECA = "tudo"; // "frente", "tras", "base", "aro", "tudo" (vista montada, só para conferir)

// ---------- parâmetros ----------
L = 64;            // largura do corpo
A = 78;            // altura do corpo
P = 30;            // profundidade total (frente + trás)
R = 9;             // raio das bordas
PAREDE = 2;

OLHO_Y = -4;       // centro do olho em relação ao centro do corpo
OLHO_D = 33;       // abertura da área ativa do GC9A01 (Ø32,4 mm)
DISPLAY_PCB_D = 38.5; // encaixe da placa redonda do display
ARO_D = 44;        // diâmetro externo do aro de luz

CAM_Y = 25;        // centro da lente da câmera
CAM_D = 7.5;       // furo da lente OV2640

BOTAO_D = 8.6;     // furo dos botões de 6x6 mm com capa
BOTOES_Y = [19, 6, -7];

BASE_L = 70; BASE_A = 14; BASE_P = 34;
USB_L = 10; USB_A = 4.2;

PARAFUSO_D = 2.2;  // M2
$fn = 64;

// ---------- utilidades ----------
module caixa_arredondada(l, a, p, r) {
  hull() for (x = [-l/2 + r, l/2 - r], y = [-a/2 + r, a/2 - r])
    translate([x, y, 0]) cylinder(r = r, h = p);
}
module torres_parafuso(h) {
  for (x = [-L/2 + 7, L/2 - 7], y = [-A/2 + 7, A/2 - 7])
    translate([x, y, 0]) difference() {
      cylinder(d = 6, h = h);
      cylinder(d = PARAFUSO_D, h = h + 1);
    }
}

// ---------- carcaça frontal ----------
module frente() {
  h = P / 2;
  difference() {
    caixa_arredondada(L, A, h, R);
    translate([0, 0, -0.01]) caixa_arredondada(L - 2*PAREDE, A - 2*PAREDE, h - PAREDE, R - PAREDE);
    // olho (tela) e rebaixo do aro de luz
    translate([0, OLHO_Y, h - PAREDE - 1]) cylinder(d = OLHO_D, h = PAREDE + 2);
    translate([0, OLHO_Y, h - 1.2]) difference() { cylinder(d = ARO_D, h = 2); cylinder(d = OLHO_D + 4, h = 2); }
    // câmera
    translate([0, CAM_Y, h - PAREDE - 1]) cylinder(d = CAM_D, h = PAREDE + 2);
    // botões na lateral direita
    for (y = BOTOES_Y) translate([L/2 - PAREDE - 1, y, h/2]) rotate([0, 90, 0]) cylinder(d = BOTAO_D, h = PAREDE + 2);
  }
  // berço da placa do display
  translate([0, OLHO_Y, h - PAREDE - 2]) difference() {
    cylinder(d = DISPLAY_PCB_D + 3, h = 2);
    cylinder(d = DISPLAY_PCB_D, h = 2.1);
  }
  torres_parafuso(h - PAREDE);
}

// ---------- carcaça traseira com alça ----------
module tras() {
  h = P / 2;
  difference() {
    caixa_arredondada(L, A, h, R);
    translate([0, 0, PAREDE]) caixa_arredondada(L - 2*PAREDE, A - 2*PAREDE, h, R - PAREDE);
    for (x = [-L/2 + 7, L/2 - 7], y = [-A/2 + 7, A/2 - 7])
      translate([x, y, -1]) cylinder(d = PARAFUSO_D, h = PAREDE + 2);
  }
  // alça em arco (como a de uma lanterna)
  translate([0, A/2 - 2, h/2]) rotate([0, 90, 0]) rotate([0, 0, -90])
    rotate_extrude(angle = 180) translate([17, 0]) circle(r = 3.6);
  // trilho para a bateria 503450
  translate([-18, -27, PAREDE]) difference() { cube([36, 52, 3]); translate([1, 1, 0]) cube([34, 50, 3.1]); }
}

// ---------- base com grade de som ----------
module base() {
  difference() {
    translate([0, 0, 0]) caixa_arredondada(BASE_L, BASE_P, BASE_A, 5);
    translate([0, 0, PAREDE]) caixa_arredondada(BASE_L - 2*PAREDE, BASE_P - 2*PAREDE, BASE_A, 4);
    // grade do alto-falante (frente)
    for (x = [-12 : 6 : 12]) translate([x - 1.5, BASE_P/2 - PAREDE - 1, 3.5]) cube([3, PAREDE + 2, 7]);
    // USB-C (trás) e chave liga/desliga (lateral)
    translate([-USB_L/2, -BASE_P/2 - 1, 5]) cube([USB_L, PAREDE + 2, USB_A]);
    translate([-BASE_L/2 - 1, -4, 5]) cube([PAREDE + 2, 8, 3.5]);
    // passagem dos fios para o corpo
    translate([-10, -6, BASE_A - PAREDE - 1]) cube([20, 12, PAREDE + 2]);
  }
  // apoio do alto-falante de 20 mm
  translate([10, 6, PAREDE]) difference() { cylinder(d = 23, h = 3); cylinder(d = 20.4, h = 3.1); }
}

// ---------- aro de luz (imprimir em translúcido) ----------
module aro() {
  difference() { cylinder(d = ARO_D - 0.4, h = 1.8); translate([0, 0, -1]) cylinder(d = OLHO_D + 4.4, h = 4); }
}

// ---------- seleção ----------
if (PECA == "frente") frente();
else if (PECA == "tras") tras();
else if (PECA == "base") base();
else if (PECA == "aro") aro();
else {
  // vista montada (o corpo fica em pé sobre a base)
  translate([0, 0, BASE_A + A/2]) rotate([90, 0, 0]) {
    color("#2c3a55") translate([0, 0, 0]) frente();
    color("#24314a") mirror([0, 0, 1]) tras();
    color("#ffb547") translate([0, OLHO_Y, P/2 - 1.2]) aro();
  }
  color("#24314a") translate([0, 0, 0]) base();
}
