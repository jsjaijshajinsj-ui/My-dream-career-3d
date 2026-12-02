import sys
import math
import random

from direct.showbase.ShowBase import ShowBase
from direct.gui.DirectGui import DirectFrame, DirectLabel, DirectButton
from direct.task import Task
from panda3d.core import (
    AmbientLight, DirectionalLight, Vec3, Vec4,
    WindowProperties, TextNode
)


class MyDreamCareer(ShowBase):

    def __init__(self):
        super().__init__()

        self.disableMouse()

        self.setBackgroundColor(0.10, 0.13, 0.19, 1)

        self.money = 2500
        self.level = 1
        self.xp = 0

        self.build_mode = False
        self.selected_object = "wall"
        self.rotation = 0

        self.objects = []
        self.colors = [
            (0.85, 0.78, 0.65, 1),
            (0.75, 0.75, 0.78, 1),
            (0.48, 0.34, 0.24, 1),
            (0.88, 0.88, 0.84, 1),
            (0.35, 0.55, 0.45, 1),
            (0.35, 0.48, 0.68, 1)
        ]
        self.color_index = 0

        self.keys = {}
        self.accepted_job = False
        self.job_completed = False

        self.setup_lighting()
        self.setup_world()
        self.setup_camera()
        self.setup_interface()
        self.setup_controls()

        self.taskMgr.add(self.update, "update")

    # -----------------------------
    # ILLUMINAZIONE
    # -----------------------------

    def setup_lighting(self):

        ambient = AmbientLight("ambient")
        ambient.setColor(Vec4(0.65, 0.65, 0.72, 1))

        ambient_np = self.render.attachNewNode(ambient)
        self.render.setLight(ambient_np)

        sun = DirectionalLight("sun")
        sun.setColor(Vec4(0.9, 0.85, 0.75, 1))

        sun_np = self.render.attachNewNode(sun)
        sun_np.setHpr(-35, -55, 0)

        self.render.setLight(sun_np)

    # -----------------------------
    # OGGETTI 3D
    # -----------------------------

    def create_cube(self, name, position, scale, color):

        obj = self.loader.loadModel("models/box")

        obj.reparentTo(self.render)
        obj.setName(name)
        obj.setPos(*position)
        obj.setScale(*scale)
        obj.setColor(*color)

        return obj

    # -----------------------------
    # MONDO DI GIOCO
    # -----------------------------

    def setup_world(self):

        # Pavimento

        self.create_cube(
            "floor",
            (0, 0, -0.3),
            (12, 12, 0.3),
            (0.72, 0.72, 0.69, 1)
        )

        # Pareti dell'ufficio

        self.create_cube(
            "back_wall",
            (0, 11, 3),
            (12, 0.25, 3),
            (0.88, 0.87, 0.83, 1)
        )

        self.create_cube(
            "left_wall",
            (-12, 0, 3),
            (0.25, 12, 3),
            (0.82, 0.83, 0.85, 1)
        )

        self.create_cube(
            "right_wall",
            (12, 0, 3),
            (0.25, 12, 3),
            (0.82, 0.83, 0.85, 1)
        )

        # Scrivania

        self.create_cube(
            "desk",
            (0, 3, 1),
            (2.5, 1.1, 0.15),
            (0.35, 0.20, 0.12, 1)
        )

        # Gambe scrivania

        for x in [-2, 2]:
            for y in [2.3, 3.7]:
                self.create_cube(
                    "desk_leg",
                    (x, y, 0.5),
                    (0.12, 0.12, 0.5),
                    (0.22, 0.22, 0.22, 1)
                )

        # Computer

        self.create_cube(
            "monitor",
            (0, 3.5, 1.9),
            (0.85, 0.12, 0.65),
            (0.08, 0.10, 0.15, 1)
        )

        self.create_cube(
            "screen",
            (0, 3.35, 1.95),
            (0.72, 0.03, 0.48),
            (0.15, 0.45, 0.65, 1)
        )

        # Sedie

        self.create_chair(-3, 2)
        self.create_chair(3, 2)

        # Piante decorative

        self.create_plant(-8, -5)
        self.create_plant(8, -5)

        # Illuminazione decorativa

        self.create_cube(
            "lamp",
            (0, -4, 5.5),
            (0.7, 0.7, 0.12),
            (1, 0.85, 0.55, 1)
        )

    def create_chair(self, x, y):

        self.create_cube(
            "chair_seat",
            (x, y, 0.9),
            (0.65, 0.65, 0.12),
            (0.18, 0.20, 0.24, 1)
        )

        self.create_cube(
            "chair_back",
            (x, y + 0.5, 1.5),
            (0.65, 0.12, 0.65),
            (0.18, 0.20, 0.24, 1)
        )

        for dx in [-0.5, 0.5]:
            for dy in [-0.5, 0.5]:
                self.create_cube(
                    "chair_leg",
                    (x + dx, y + dy, 0.4),
                    (0.09, 0.09, 0.4),
                    (0.12, 0.12, 0.12, 1)
                )

    def create_plant(self, x, y):

        self.create_cube(
            "plant_pot",
            (x, y, 0.35),
            (0.45, 0.45, 0.35),
            (0.55, 0.30, 0.18, 1)
        )

        plant = self.loader.loadModel("models/misc/sphere")
        plant.reparentTo(self.render)
        plant.setPos(x, y, 1.4)
        plant.setScale(0.7)
        plant.setColor(0.18, 0.48, 0.22, 1)

    # -----------------------------
    # TELECAMERA
    # -----------------------------

    def setup_camera(self):

        self.player_pos = Vec3(0, -8, 0)
        self.heading = 0
        self.pitch = 0

        self.camera.setPos(
            self.player_pos.x,
            self.player_pos.y,
            2.2
        )

        self.camera.setHpr(0, 0, 0)

    # -----------------------------
    # INTERFACCIA
    # -----------------------------

    def setup_interface(self):

        self.hud = DirectFrame(
            frameColor=(0.04, 0.06, 0.10, 0.90),
            frameSize=(-1.35, 1.35, -0.13, 0.13),
            pos=(0, 0, 0.88)
        )

        self.status = DirectLabel(
            parent=self.hud,
            text="MY DREAM CAREER 3D",
            text_scale=0.052,
            text_fg=(1, 1, 1, 1),
            frameColor=(0, 0, 0, 0),
            pos=(-0.85, 0, 0)
        )

        self.money_label = DirectLabel(
            parent=self.hud,
            text="€ 2.500",
            text_scale=0.045,
            text_fg=(0.5, 0.95, 0.65, 1),
            frameColor=(0, 0, 0, 0),
            pos=(0.65, 0, 0)
        )

        self.level_label = DirectLabel(
            parent=self.hud,
            text="LIVELLO 1",
            text_scale=0.04,
            text_fg=(1, 0.85, 0.45, 1),
            frameColor=(0, 0, 0, 0),
            pos=(1.02, 0, 0)
        )

        self.info = DirectLabel(
            text="WASD: movimento | Frecce: visuale",
            text_scale=0.04,
            text_fg=(1, 1, 1, 1),
            frameColor=(0.04, 0.06, 0.10, 0.8),
            frameSize=(-1.3, 1.3, -0.09, 0.09),
            pos=(0, 0, -0.88)
        )

        self.job_button = DirectButton(
            text="INCARICO CLIENTE",
            scale=0.055,
            pos=(-1.02, 0, 0.70),
            command=self.show_job
        )

        self.build_button = DirectButton(
            text="MODALITA' PROGETTAZIONE",
            scale=0.05,
            pos=(0.88, 0, 0.70),
            command=self.toggle_build
        )

        self.job_label = DirectLabel(
            text="",
            text_scale=0.045,
            text_fg=(1, 0.9, 0.6, 1),
            frameColor=(0.04, 0.06, 0.10, 0.85),
            frameSize=(-0.8, 0.8, -0.32, 0.32),
            pos=(0, 0, 0.15),
            text_wordwrap=25
        )

    # -----------------------------
    # CONTROLLI
    # -----------------------------

    def setup_controls(self):

        for key in ["w", "a", "s", "d",
                    "arrow_left", "arrow_right",
                    "arrow_up", "arrow_down"]:

            self.keys[key] = False

            self.accept(key, self.set_key, [key, True])
            self.accept(key + "-up", self.set_key, [key, False])

        self.accept("escape", sys.exit)

        self.accept("b", self.toggle_build)
        self.accept("1", self.select_object, ["wall"])
        self.accept("2", self.select_object, ["desk"])
        self.accept("3", self.select_object, ["sofa"])
        self.accept("4", self.select_object, ["plant"])

        self.accept("space", self.place_object)
        self.accept("r", self.rotate_object)
        self.accept("c", self.change_color)
        self.accept("j", self.accept_job)
        self.accept("enter", self.complete_job)

    def set_key(self, key, value):
        self.keys[key] = value

    # -----------------------------
    # MOVIMENTO
    # -----------------------------

    def update(self, task):

        dt = min(globalClock.getDt(), 0.05)

        speed = 7 * dt

        if self.keys["arrow_left"]:
            self.heading += 65 * dt

        if self.keys["arrow_right"]:
            self.heading -= 65 * dt

        if self.keys["arrow_up"]:
            self.pitch = min(self.pitch + 45 * dt, 35)

        if self.keys["arrow_down"]:
            self.pitch = max(self.pitch - 45 * dt, -35)

        angle = math.radians(self.heading)

        forward = Vec3(
            -math.sin(angle),
            math.cos(angle),
            0
        )

        right = Vec3(
            math.cos(angle),
            math.sin(angle),
            0
        )

        if self.keys["w"]:
            self.player_pos += forward * speed

        if self.keys["s"]:
            self.player_pos -= forward * speed

        if self.keys["a"]:
            self.player_pos -= right * speed

        if self.keys["d"]:
            self.player_pos += right * speed

        self.player_pos.x = max(-10, min(10, self.player_pos.x))
        self.player_pos.y = max(-10, min(9, self.player_pos.y))

        self.camera.setPos(
            self.player_pos.x,
            self.player_pos.y,
            2.2
        )

        self.camera.setHpr(
            self.heading,
            self.pitch,
            0
        )

        return Task.cont

    # -----------------------------
    # PROGETTAZIONE
    # -----------------------------

    def toggle_build(self):

        self.build_mode = not self.build_mode

        if self.build_mode:
            self.info["text"] = (
                "PROGETTAZIONE: 1 Parete | 2 Scrivania | "
                "3 Divano | 4 Pianta | SPAZIO Inserisci | "
                "R Ruota | C Colore"
            )
        else:
            self.info["text"] = (
                "WASD: movimento | Frecce: visuale | B: Progetta"
            )

    def select_object(self, obj):

        self.selected_object = obj
        self.info["text"] = "Oggetto selezionato: " + obj

    def rotate_object(self):

        self.rotation += 90

    def change_color(self):

        self.color_index = (
            self.color_index + 1
        ) % len(self.colors)

        self.info["text"] = "Nuovo materiale selezionato!"

    def place_object(self):

        if not self.build_mode:
            return

        angle = math.radians(self.heading)

        x = self.player_pos.x - math.sin(angle) * 4
        y = self.player_pos.y + math.cos(angle) * 4

        x = round(x / 0.5) * 0.5
        y = round(y / 0.5) * 0.5

        color = self.colors[self.color_index]

        if self.selected_object == "wall":

            obj = self.create_cube(
                "new_wall",
                (x, y, 1.5),
                (2, 0.15, 1.5),
                color
            )

            cost = 120

        elif self.selected_object == "desk":

            obj = self.create_cube(
                "new_desk",
                (x, y, 0.9),
                (1.3, 0.7, 0.12),
                color
            )

            cost = 180

        elif self.selected_object == "sofa":

            obj = self.create_cube(
                "new_sofa",
                (x, y, 0.8),
                (1.5, 0.7, 0.5),
                color
            )

            cost = 350

        elif self.selected_object == "plant":

            obj = self.loader.loadModel("models/misc/sphere")
            obj.reparentTo(self.render)
            obj.setPos(x, y, 1)
            obj.setScale(0.65)
            obj.setColor(0.18, 0.48, 0.22, 1)

            cost = 60

        else:
            return

        if self.money < cost:
            obj.removeNode()
            self.info["text"] = "Non hai abbastanza denaro!"
            return

        obj.setH(self.rotation)

        self.money -= cost

        self.objects.append(obj)

        self.update_labels()

        self.info["text"] = (
            "Oggetto inserito! Costo: € " + str(cost)
        )

    # -----------------------------
    # CLIENTI E INCARICHI
    # -----------------------------

    def show_job(self):

        if self.accepted_job:
            self.job_label["text"] = (
                "Hai già un incarico attivo!\n"
                "Completa il progetto e premi INVIO."
            )
            return

        self.job_label["text"] = (
            "NUOVO CLIENTE\n\n"
            "Un cliente vuole rinnovare il suo soggiorno.\n\n"
            "Richiesta:\n"
            "- Una nuova parete decorativa\n"
            "- Una scrivania moderna\n"
            "- Un ambiente elegante\n\n"
            "Ricompensa: € 1.200\n\n"
            "Premi J per accettare."
        )

    def accept_job(self):

        if self.accepted_job or self.job_completed:
            return

        self.accepted_job = True

        self.job_label["text"] = (
            "INCARICO ACCETTATO!\n\n"
            "Realizza almeno una parete e una scrivania.\n"
            "Quando hai finito premi INVIO."
        )

    def complete_job(self):

        if not self.accepted_job:
            return

        if len(self.objects) < 2:
            self.job_label["text"] = (
                "PROGETTO INCOMPLETO!\n\n"
                "Devi inserire almeno due oggetti."
            )
            return

        self.accepted_job = False
        self.job_completed = True

        self.money += 1200
        self.xp += 100

        if self.xp >= 100:
            self.level += 1
            self.xp = 0

        self.update_labels()

        self.job_label["text"] = (
            "COMPLIMENTI!\n\n"
            "Il cliente ha approvato il progetto.\n\n"
            "Hai guadagnato € 1.200!\n"
            "Hai ottenuto 100 XP!"
        )

    # -----------------------------
    # AGGIORNAMENTO INTERFACCIA
    # -----------------------------

    def update_labels(self):

        self.money_label["text"] = (
            "€ " + format(self.money, ",").replace(",", ".")
        )

        self.level_label["text"] = (
            "LIVELLO " + str(self.level)
        )


# -----------------------------
# AVVIO DEL GIOCO
# -----------------------------

if __name__ == "__main__":

    game = MyDreamCareer()
    game.run()
