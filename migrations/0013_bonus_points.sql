-- بونص نقاط يمنحه المسؤول لحساب معيّن، بيتضاف على مجموع نقاطه في المتصدرين
-- من غير ما نلفّق محاولات أو نلمس سجل نتائجه.
ALTER TABLE users ADD COLUMN bonus_points INTEGER NOT NULL DEFAULT 0;
