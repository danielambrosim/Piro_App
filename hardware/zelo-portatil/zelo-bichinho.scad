// Zelo de bolso (bichinho): carcaça imprimível, conceito v0.1
// Abra no OpenSCAD (gratuito), escolha PECA, aperte F6 e exporte o STL com F7.
// Medidas em mm. Confira as peças reais com paquímetro antes de imprimir.
// Impressão: corpo em PLA ou PETG fosco (creme), pezinhos em TPU, antenas com pontas em filamento translúcido.
// Eixos: Z para cima, a frente do Zelo olha para -Y.

PECA = "tudo"; // "frente", "tras", "pe", "antena", "tudo" (vista montada, só para conferir)

// ---------- parâmetros ----------
// Perfil da gota: [raio, altura]. É o mesmo do modelo 3D (index.html).
PERFIL = [[0,-34],[14,-33.5],[23,-30],[28.5,-22],[30,-10],[29.5,2],[27,13],[22,22],[14.5,28.5],[6,31.5],[0,32]];
ACHATA = 0.6;     // profundidade = 60 % da largura
PAREDE = 2;

OLHO_Z = 0;        OLHO_D = 33.4;   // abertura do display GC9A01 (área ativa Ø32,4)
MOLDURA_D = 44;    // moldura creme do olho (rebaixo de 1,2 mm)
CAM_Z = 26;        CAM_D = 5;       // furo da lente
CABECA_D = 11.4;   // furo do botão da cabeça (OK)
ANTENA_D = 4.2;    ANTENA_X = 12.5;
BRACO_Z = -8;      BRACO_D = 8.6;   // furos dos botões laterais (− e +)
USB_L = 10;        USB_A = 4;
PARAFUSO_D = 2.2;
$fn = 72;

// ---------- corpo ----------
module gota(enc = 0) {
  // enc > 0 encolhe o perfil (para fazer o oco)
  scale([1, ACHATA, 1]) rotate_extrude()
    polygon([for (p = PERFIL) [max(0, p[0] - enc), p[1] * (1 - enc / 40)]]);
}
module casca() { difference() { gota(); gota(PAREDE / ACHATA * 0.9); } }
module meio(frente) { // corta a gota ao meio (plano XZ)
  intersection() { casca(); translate([-50, frente ? -50 : 0, -50]) cube([100, 50, 100]); }
}

module furos_frente() {
  translate([0, -30, OLHO_Z]) rotate([-90, 0, 0]) cylinder(d = OLHO_D, h = 30);                 // olho
  translate([0, -30 * ACHATA - 0.6, OLHO_Z]) rotate([-90, 0, 0])
    difference() { cylinder(d = MOLDURA_D, h = 1.8); cylinder(d = OLHO_D + 4, h = 2); }        // rebaixo da moldura
  translate([0, -20, CAM_Z]) rotate([-90, 0, 0]) cylinder(d = CAM_D, h = 20);                  // câmera
}
module furos_comuns() {
  translate([0, 0, 25]) cylinder(d = CABECA_D, h = 20);                                        // cabeça = OK
  for (s = [-1, 1]) translate([s * ANTENA_X, 0, 22]) rotate([0, s * 22, 0]) cylinder(d = ANTENA_D, h = 20); // antenas
  for (s = [-1, 1]) translate([s * 20, 0, BRACO_Z]) rotate([0, s * 90, 0]) cylinder(d = BRACO_D, h = 20); // braços (− e +)
  for (x = [-6 : 3 : 6]) translate([x - 0.75, -6, -40]) cube([1.5, 12, 10]);                   // grade de som (embaixo)
}

module frente() {
  difference() { meio(true); furos_frente(); furos_comuns(); }
  // berço da placa redonda do display (Ø38,5)
  translate([0, -30 * ACHATA + PAREDE + 2.5, OLHO_Z]) rotate([-90, 0, 0])
    difference() { cylinder(d = 42, h = 2); translate([0, 0, -1]) cylinder(d = 38.6, h = 4); }
  // torres dos parafusos
  for (p = [[-18, -18], [18, -18], [0, 20]]) translate([p[0], -6, p[1]]) rotate([-90, 0, 0])
    difference() { cylinder(d = 6, h = 6); cylinder(d = PARAFUSO_D, h = 7); }
}

module tras() {
  difference() {
    meio(false);
    furos_comuns();
    translate([-USB_L / 2, 10, -24 - USB_A / 2]) cube([USB_L, 20, USB_A]);                     // USB-C
    translate([-4, 10, -16]) cube([8, 20, 3.5]);                                                // chave liga/desliga
    for (p = [[-18, -18], [18, -18], [0, 20]]) translate([p[0], 0, p[1]]) rotate([-90, 0, 0]) cylinder(d = PARAFUSO_D, h = 30);
  }
  // argola para chaveiro
  translate([0, 30 * ACHATA * 0.55, 24]) rotate([0, 90, 0]) rotate_extrude() translate([4.5, 0]) circle(r = 1.4);
  // berço da bateria 602535 (25 × 35 × 6, em pé)
  translate([-13.5, 1, -25]) difference() { cube([27, 8, 37]); translate([1, 1, 1]) cube([25, 6.2, 36]); }
}

module pe()     { scale([1, 1.2, 0.55]) sphere(r = 7); }                 // imprimir 2 em TPU
module antena() { cylinder(d1 = 4.8, d2 = 3.2, h = 12); translate([0, 0, 14.5]) sphere(r = 4); } // imprimir 2

// ---------- seleção ----------
if (PECA == "frente") frente();
else if (PECA == "tras") tras();
else if (PECA == "pe") pe();
else if (PECA == "antena") antena();
else {
  color("#fff4e6") frente();
  color("#f1dfc8") tras();
  for (s = [-1, 1]) color("#ffd9bf") translate([s * 11, -2, -33]) pe();
  for (s = [-1, 1]) color("#ffb547") translate([s * ANTENA_X, 0, 27]) rotate([0, s * 22, 0]) antena();
}
