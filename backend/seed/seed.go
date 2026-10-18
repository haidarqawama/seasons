// Package seed mengisi data awal: site settings, menu, review, dan admin default.
// Bersifat idempotent: hanya mengisi tabel yang masih kosong, jadi aman
// dijalankan setiap kali server start.
package seed

import (
	"context"
	"database/sql"
	"fmt"

	"golang.org/x/crypto/bcrypt"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

// Result merangkum berapa data yang diisi pada pemanggilan terakhir.
type Result struct {
	SiteSettings int
	Categories   int
	Items        int
	Gallery      int
	Reviews      int
	Admins       int
}

// Run menjalankan seed data awal.
func Run(ctx context.Context, conn *sql.DB, adminUsername, adminPassword string) (Result, error) {
	var res Result

	siteRepo := repository.NewSiteRepository(conn)
	menuRepo := repository.NewMenuRepository(conn)
	galleryRepo := repository.NewGalleryRepository(conn)
	reviewRepo := repository.NewReviewRepository(conn)
	adminRepo := repository.NewAdminRepository(conn)

	// Site settings
	settings := SiteSettings()
	count, err := siteRepo.Count(ctx)
	if err != nil {
		return res, err
	}
	if count == 0 {
		if err := siteRepo.UpsertMany(ctx, settings); err != nil {
			return res, err
		}
		res.SiteSettings = len(settings)
	}

	// Menu: kategori + item
	catCount, err := menuRepo.CountCategories(ctx)
	if err != nil {
		return res, err
	}
	if catCount == 0 {
		for i, c := range Categories() {
			category := model.MenuCategory{
				Name:      c.Name,
				Slug:      c.Slug,
				SortOrder: (i + 1) * 10,
			}
			if err := menuRepo.CreateCategory(ctx, &category); err != nil {
				return res, fmt.Errorf("seed kategori %q: %w", c.Name, err)
			}
			res.Categories++

			for j, item := range c.Items {
				menuItem := model.MenuItem{
					CategoryID:    category.ID,
					Name:          item.Name,
					Description:   item.Description,
					Price:         item.Price,
					IsRecommended: item.Recommended,
					IsAvailable:   true,
					SortOrder:     (j + 1) * 10,
				}
				if err := menuRepo.CreateItem(ctx, &menuItem); err != nil {
					return res, fmt.Errorf("seed item %q: %w", item.Name, err)
				}
				res.Items++
			}
		}
	}

	// Gallery (foto diisi lewat dashboard admin, jadi seed tidak memaksa isi)
	galleryCount, err := galleryRepo.Count(ctx)
	if err != nil {
		return res, err
	}
	if galleryCount == 0 {
		for i, g := range Gallery() {
			entry := model.Gallery{
				ImagePath: g.ImagePath,
				Label:     g.Label,
				SortOrder: (i + 1) * 10,
			}
			if err := galleryRepo.Create(ctx, &entry); err != nil {
				return res, fmt.Errorf("seed galeri %q: %w", g.Label, err)
			}
			res.Gallery++
		}
	}

	// Reviews
	reviewCount, err := reviewRepo.Count(ctx)
	if err != nil {
		return res, err
	}
	if reviewCount == 0 {
		for i, r := range Reviews() {
			review := model.Review{
				Author:      r.Author,
				Body:        r.Body,
				Rating:      r.Rating,
				Source:      r.Source,
				IsPublished: true,
				SortOrder:   (i + 1) * 10,
			}
			if err := reviewRepo.Create(ctx, &review); err != nil {
				return res, fmt.Errorf("seed review: %w", err)
			}
			res.Reviews++
		}
	}

	// Admin default
	adminCount, err := adminRepo.Count(ctx)
	if err != nil {
		return res, err
	}
	if adminCount == 0 {
		hash, err := bcrypt.GenerateFromPassword([]byte(adminPassword), bcrypt.DefaultCost)
		if err != nil {
			return res, fmt.Errorf("hash password admin: %w", err)
		}
		admin := model.AdminUser{Username: adminUsername, PasswordHash: string(hash)}
		if err := adminRepo.Create(ctx, &admin); err != nil {
			return res, fmt.Errorf("seed admin: %w", err)
		}
		res.Admins = 1
	}

	return res, nil
}
